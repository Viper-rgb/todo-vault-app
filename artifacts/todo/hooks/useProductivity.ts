import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import { AppState, AppStateStatus } from "react-native";

const PROD_KEY = "@todo_productivity";
// Grace period: transitions shorter than this are treated as screen sleep, not real leaves
const GRACE_MS = 10_000;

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

  // All values touched inside AppState handler are kept in refs to avoid stale closures
  const distractionRef = useRef(0);
  const longestRef = useRef(0);
  const focusActiveRef = useRef(false);
  const focusStartRef = useRef<number | null>(null);
  const backgroundAtRef = useRef<number | null>(null);
  const focusIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Grace period timer — cleared if app returns within GRACE_MS
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load persisted data once on mount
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

  const clearGrace = () => {
    if (graceTimerRef.current !== null) {
      clearTimeout(graceTimerRef.current);
      graceTimerRef.current = null;
    }
  };

  // Restarts the display interval from the existing focusStartRef timestamp.
  // Because elapsed = Date.now() - focusStartRef, the first tick after resume
  // immediately shows the correct total time including any sleep period.
  const resumeInterval = () => {
    if (focusIntervalRef.current) clearInterval(focusIntervalRef.current);
    focusIntervalRef.current = setInterval(() => {
      if (focusStartRef.current !== null) {
        setFocusSeconds(Math.floor((Date.now() - focusStartRef.current) / 1000));
      }
    }, 1000);
  };

  // Called by the grace timer when the app has truly been away for GRACE_MS
  const handleRealLeave = () => {
    graceTimerRef.current = null;

    if (focusActiveRef.current) {
      // Break the focus session
      focusActiveRef.current = false;
      setFocusActive(false);

      if (focusIntervalRef.current) {
        clearInterval(focusIntervalRef.current);
        focusIntervalRef.current = null;
      }

      if (focusStartRef.current !== null) {
        const elapsed = Math.floor((Date.now() - focusStartRef.current) / 1000);
        const newLongest = Math.max(longestRef.current, elapsed);
        longestRef.current = newLongest;
        setLongestFocusSeconds(newLongest);
        persist(distractionRef.current, newLongest);
        focusStartRef.current = null;
      }

      setPopup("broken");
    }
  };

  useEffect(() => {
    const handleStateChange = (next: AppStateStatus) => {
      if (next === "background" || next === "inactive") {
        // Record when we left (only on the first transition in a leave sequence)
        if (backgroundAtRef.current === null) {
          backgroundAtRef.current = Date.now();
        }

        // Arm the grace timer (idempotent — clear any existing one first)
        clearGrace();
        graceTimerRef.current = setTimeout(handleRealLeave, GRACE_MS);

      } else if (next === "active") {
        const leftAt = backgroundAtRef.current;
        backgroundAtRef.current = null;

        // App returned — cancel the grace timer
        clearGrace();

        if (leftAt !== null) {
          const elapsed = Date.now() - leftAt;

          if (elapsed > 60_000) {
            // Long absence → distraction (only when NOT in focus, or focus already broken)
            if (!focusActiveRef.current) {
              const newCount = distractionRef.current + 1;
              distractionRef.current = newCount;
              setDistractionCount(newCount);
              persist(newCount, longestRef.current);
              setPopup("drifted");
            }
          }
        }

        // If focus is still active (screen was just sleeping), restart the display
        // interval so the timer shows the correct elapsed time immediately
        if (focusActiveRef.current && focusStartRef.current !== null) {
          resumeInterval();
        }
      }
    };

    const sub = AppState.addEventListener("change", handleStateChange);
    return () => {
      sub.remove();
      clearGrace();
    };
  }, []);

  const startFocus = () => {
    if (focusIntervalRef.current) clearInterval(focusIntervalRef.current);
    focusStartRef.current = Date.now();
    focusActiveRef.current = true;
    setFocusActive(true);
    setFocusSeconds(0);
    resumeInterval();
  };

  const stopFocus = () => {
    focusActiveRef.current = false;
    setFocusActive(false);

    if (focusIntervalRef.current) {
      clearInterval(focusIntervalRef.current);
      focusIntervalRef.current = null;
    }

    if (focusStartRef.current !== null) {
      const elapsed = Math.floor((Date.now() - focusStartRef.current) / 1000);
      const newLongest = Math.max(longestRef.current, elapsed);
      longestRef.current = newLongest;
      setLongestFocusSeconds(newLongest);
      persist(distractionRef.current, newLongest);
      focusStartRef.current = null;
    }

    setFocusSeconds(0);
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
    dismissPopup,
  };
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}
