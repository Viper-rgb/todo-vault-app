import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio, AVPlaybackStatus } from "expo-av";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

const SONG_KEY = "@todo_vault_song";

const SONGS = [
  require("@/assets/audio/song1.mp3"),
  require("@/assets/audio/song2.mp3"),
];
const SONG_LABELS = ["TRACK 01", "TRACK 02"];

export function useVaultAudio() {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [songIndex, setSongIndex] = useState(0);
  const mountedRef = useRef(true);
  // Track whether we have a loaded sound ready to resume (vs nothing loaded)
  const loadedIndexRef = useRef<number | null>(null);

  // ── Setup audio mode once on mount ────────────────────────────────────────
  useEffect(() => {
    mountedRef.current = true;

    if (Platform.OS !== "web") {
      Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: false,
      })
        .then(() => console.log("[Audio] mode configured"))
        .catch((e) => console.warn("[Audio] setAudioModeAsync error:", e));
    }

    // Load persisted song index
    AsyncStorage.getItem(SONG_KEY)
      .then((v) => {
        if (!mountedRef.current || v === null) return;
        const idx = parseInt(v, 10);
        if (idx === 0 || idx === 1) {
          console.log("[Audio] restored song index:", idx);
          setSongIndex(idx);
        }
      })
      .catch(() => {});

    return () => {
      mountedRef.current = false;
      unloadCurrent();
    };
  }, []);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const unloadCurrent = async () => {
    const snd = soundRef.current;
    if (!snd) return;
    soundRef.current = null;
    loadedIndexRef.current = null;
    try {
      await snd.stopAsync();
      await snd.unloadAsync();
      console.log("[Audio] unloaded");
    } catch (e) {
      console.warn("[Audio] unload error:", e);
    }
  };

  const onPlaybackStatus = (status: AVPlaybackStatus) => {
    if (!mountedRef.current) return;
    if (!status.isLoaded) {
      console.warn("[Audio] status not loaded:", status);
      setIsPlaying(false);
      return;
    }
    setIsPlaying(status.isPlaying);
  };

  // Loads a song by index and starts playback immediately.
  const loadAndPlay = useCallback(async (idx: number) => {
    console.log("[Audio] loadAndPlay idx:", idx);
    await unloadCurrent();
    if (!mountedRef.current) return;

    try {
      const { sound } = await Audio.Sound.createAsync(
        SONGS[idx],
        {
          shouldPlay: true,
          isLooping: true,
          volume: 1.0,
          isMuted: false,
        },
        onPlaybackStatus
      );

      if (!mountedRef.current) {
        await sound.unloadAsync();
        return;
      }

      soundRef.current = sound;
      loadedIndexRef.current = idx;
      console.log("[Audio] loaded and playing idx:", idx);
    } catch (e) {
      console.error("[Audio] loadAndPlay error:", e);
    }
  }, []);

  // ── Public controls ───────────────────────────────────────────────────────
  const togglePlay = useCallback(async () => {
    if (Platform.OS === "web") return;

    const snd = soundRef.current;

    if (!snd || loadedIndexRef.current === null) {
      // Nothing loaded — load and play current song
      console.log("[Audio] togglePlay → nothing loaded, starting fresh");
      await loadAndPlay(songIndex);
      return;
    }

    try {
      const status = await snd.getStatusAsync();
      if (!status.isLoaded) {
        console.warn("[Audio] togglePlay → sound not loaded, reloading");
        await loadAndPlay(songIndex);
        return;
      }

      if (status.isPlaying) {
        console.log("[Audio] togglePlay → pausing");
        await snd.pauseAsync();
      } else {
        console.log("[Audio] togglePlay → resuming");
        await snd.playAsync();
      }
    } catch (e) {
      console.error("[Audio] togglePlay error:", e);
    }
  }, [songIndex, loadAndPlay]);

  const nextSong = useCallback(async () => {
    if (Platform.OS === "web") return;

    const next = (songIndex + 1) % SONGS.length;
    console.log("[Audio] nextSong →", next);

    // Check if we were playing before switching
    let wasPlaying = false;
    const snd = soundRef.current;
    if (snd) {
      try {
        const status = await snd.getStatusAsync();
        wasPlaying = status.isLoaded && status.isPlaying;
      } catch {}
    }

    setSongIndex(next);
    AsyncStorage.setItem(SONG_KEY, String(next)).catch(() => {});

    if (wasPlaying) {
      // Auto-play the next track
      await loadAndPlay(next);
    } else {
      // Just unload the old one; user will press play when ready
      await unloadCurrent();
    }
  }, [songIndex, loadAndPlay]);

  return {
    isPlaying,
    songIndex,
    songLabel: SONG_LABELS[songIndex],
    togglePlay,
    nextSong,
    isWebUnsupported: Platform.OS === "web",
  };
}
