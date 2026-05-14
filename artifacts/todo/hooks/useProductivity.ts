import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import { AppState, AppStateStatus } from "react-native";

const PROD_KEY = "@todo_productivity";

// How long away (ms) before we consider the user truly left the app
// Screen sleep that resolves in < BREAK_THRESHOLD is silently ignored
const BREAK_THRESHOLD_MS = 10_000;
// How long away (no focus) before we count a distraction
const DISTRACTION_THRESHOLD_MS = 60_000;

interface PersistedData {
  distractionCount: number;
  longestFocusSeconds: number;
}

export type PopupType = "drifted" | "broken" | null;

export function useProductivity() {
  const [distractionCount, setDistractionCount] = useState(0);
  const [longestFocusSeconds, setLongestFocusSeconds] = useState(0);
  const [focusActive, setFocusActive] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(0);
  const [popup, setPopup] = useState<PopupType>(null);

  // Refs — never go stale inside AppState handlers
  const distractionRef = useRef(0);
  const longestRef = useRef(0);
  const focusActiveRef = useRef(false);
  const focusStartRef = useRef<number | null>(null);
  const backgroundAtRef = useRef<number | null>(null);
  const focusIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Persistence ──────────────────────────────────────────────────────────
  useEffect(() => {
    AsyncStorage.getItem(PROD_KEY).then((raw) => {
      if (!raw) return;
      try {
        const data: PersistedData = JSON.parse(raw);
        distractionRef.current = data.distractionCount;
        longestRef.current = data.longestFocusSeconds;
        setDistractionCount(data.distractionCount);
        setLongestFocusSeconds(data.longestFocusSeconds);
      } catch {}
    });
  }, []);

  const persist = (count: number, longest: number) => {
    AsyncStorage.setItem(
      PROD_KEY,
      JSON.stringify({ distractionCount: count, longestFocusSeconds: longest })
    ).catch(() => {});
  };

  // ── Interval helpers ─────────────────────────────────────────────────────
  const stopInterval = () => {
    if (focusIntervalRef.current !== null) {
      clearInterval(focusIntervalRef.current);
      focusIntervalRef.current = null;
    }
  };

  // Starts (or restarts) the 1-second display tick.
  // Uses the wall-clock start time so elapsed is always correct even after gaps.
  const startInterval = () => {
    stopInterval();
    focusIntervalRef.current = setInterval(() => {
      if (focusStartRef.current !== null) {
        setFocusSeconds(Math.floor((Date.now() - focusStartRef.current) / 1000));
      }
    }, 1000);
  };

  // Fully ends a focus session — stops timer, saves longest, resets refs.
  const endSession = (saveElapsed: boolean) => {
    focusActiveRef.current = false;
    setFocusActive(false);
    stopInterval();

    if (saveElapsed && focusStartRef.current !== null) {
      const elapsed = Math.floor((Date.now() - focusStartRef.current) / 1000);
      const newLongest = Math.max(longestRef.current, elapsed);
      longestRef.current = newLongest;
      setLongestFocusSeconds(newLongest);
      persist(distractionRef.current, newLongest);
    }

    focusStartRef.current = null;
    setFocusSeconds(0);
  };

  // ── AppState listener ─────────────────────────────────────────────────────
  // KEY DESIGN: ALL decisions are made on RESUME (active), not via background
  // timers. Background JS execution can be suspended by the OS, making
  // setTimeout unreliable. We simply record the timestamp when leaving and
  // evaluate it when we come back.
  useEffect(() => {
    const handleStateChange = (next: AppStateStatus) => {
      if (next === "background" || next === "inactive") {
        // Record first leave timestamp (inactive fires before background on iOS)
        if (backgroundAtRef.current === null) {
          backgroundAtRef.current = Date.now();
        }
        // Pause display interval while away — it will be restarted on resume
        // if the session is still valid. Saves battery and avoids stale ticks.
        stopInterval();

      } else if (next === "active") {
        const leftAt = backgroundAtRef.current;
        backgroundAtRef.current = null;

        if (leftAt === null) return; // no recorded leave, nothing to evaluate

        const elapsed = Date.now() - leftAt;

        if (focusActiveRef.current) {
          if (elapsed > BREAK_THRESHOLD_MS) {
            // User was truly away — break the focus session
            endSession(true);
            setPopup("broken");
          } else {
            // Brief gap (screen blink, quick switch < 10s) — resume silently
            startInterval();
          }
        } else {
          // No active focus session — check for distraction
          if (elapsed > DISTRACTION_THRESHOLD_MS) {
            const newCount = distractionRef.current + 1;
            distractionRef.current = newCount;
            setDistractionCount(newCount);
            persist(newCount, longestRef.current);
            setPopup("drifted");
          }
        }
      }
    };

    const sub = AppState.addEventListener("change", handleStateChange);
    return () => {
      sub.remove();
      stopInterval();
    };
  }, []);

  // ── Public API ────────────────────────────────────────────────────────────
  const startFocus = () => {
    stopInterval(); // guard against duplicate intervals
    focusStartRef.current = Date.now();
    focusActiveRef.current = true;
    setFocusActive(true);
    setFocusSeconds(0);
    startInterval();
  };

  const stopFocus = () => {
    endSession(true);
  };

  const resetDistractions = () => {
    distractionRef.current = 0;
    setDistractionCount(0);
    persist(0, longestRef.current);
  };

  const dismissPopup = () => setPopup(null);

  return {
    distractionCount,
    focusActive,
    focusSeconds,
    longestFocusSeconds,
    popup,
    startFocus,
    stopFocus,
    resetDistractions,
    dismissPopup,
  };
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}
