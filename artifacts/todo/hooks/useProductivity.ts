import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import { AppState, AppStateStatus } from "react-native";

const PROD_KEY = "@todo_productivity";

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

  // Refs so AppState handler never has stale closure values
  const distractionRef = useRef(0);
  const longestRef = useRef(0);
  const focusActiveRef = useRef(false);
  const focusStartRef = useRef<number | null>(null);
  const backgroundAtRef = useRef<number | null>(null);
  const focusIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load persisted data once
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

  // AppState listener — runs once, uses only refs inside
  useEffect(() => {
    const handleStateChange = (next: AppStateStatus) => {
      if (next === "background" || next === "inactive") {
        backgroundAtRef.current = Date.now();

        if (focusActiveRef.current) {
          // Pause focus session
          focusActiveRef.current = false;
          setFocusActive(false);
          if (focusIntervalRef.current) {
            clearInterval(focusIntervalRef.current);
            focusIntervalRef.current = null;
          }
          // Save longest if this session was longer
          if (focusStartRef.current) {
            const elapsed = Math.floor((Date.now() - focusStartRef.current) / 1000);
            const newLongest = Math.max(longestRef.current, elapsed);
            longestRef.current = newLongest;
            setLongestFocusSeconds(newLongest);
            persist(distractionRef.current, newLongest);
            focusStartRef.current = null;
          }
          setPopup("broken");
        }
      } else if (next === "active") {
        if (backgroundAtRef.current !== null) {
          const elapsed = Date.now() - backgroundAtRef.current;
          backgroundAtRef.current = null;
          if (elapsed > 60_000) {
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
    return () => sub.remove();
  }, []);

  const startFocus = () => {
    if (focusIntervalRef.current) clearInterval(focusIntervalRef.current);
    focusStartRef.current = Date.now();
    focusActiveRef.current = true;
    setFocusActive(true);
    setFocusSeconds(0);

    focusIntervalRef.current = setInterval(() => {
      if (focusStartRef.current) {
        setFocusSeconds(Math.floor((Date.now() - focusStartRef.current) / 1000));
      }
    }, 1000);
  };

  const stopFocus = () => {
    focusActiveRef.current = false;
    setFocusActive(false);
    if (focusIntervalRef.current) {
      clearInterval(focusIntervalRef.current);
      focusIntervalRef.current = null;
    }
    if (focusStartRef.current) {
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
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}
