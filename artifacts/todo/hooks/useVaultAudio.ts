import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";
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
  // Track whether the component is still mounted to avoid state updates after unmount
  const mountedRef = useRef(true);

  // Load persisted song preference once
  useEffect(() => {
    mountedRef.current = true;
    AsyncStorage.getItem(SONG_KEY)
      .then((v) => {
        if (mountedRef.current && v !== null) {
          const idx = parseInt(v, 10);
          if (idx === 0 || idx === 1) setSongIndex(idx);
        }
      })
      .catch(() => {});

    // Set audio mode for background-friendly playback
    if (Platform.OS !== "web") {
      Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      }).catch(() => {});
    }

    return () => {
      mountedRef.current = false;
      unloadSound();
    };
  }, []);

  const unloadSound = async () => {
    const snd = soundRef.current;
    if (snd) {
      soundRef.current = null;
      try {
        await snd.stopAsync();
        await snd.unloadAsync();
      } catch {}
    }
  };

  const loadAndPlay = useCallback(async (idx: number) => {
    // Unload any current sound first to prevent overlap
    await unloadSound();
    if (!mountedRef.current) return;

    try {
      const { sound } = await Audio.Sound.createAsync(SONGS[idx], {
        shouldPlay: true,
        isLooping: true,
      });
      if (!mountedRef.current) {
        await sound.unloadAsync();
        return;
      }
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (!mountedRef.current) return;
        if (status.isLoaded) {
          setIsPlaying(status.isPlaying);
        }
      });
    } catch {}
  }, []);

  const togglePlay = useCallback(async () => {
    if (Platform.OS === "web") return;
    const snd = soundRef.current;
    if (!snd) {
      // Nothing loaded yet — start playing
      await loadAndPlay(songIndex);
      return;
    }
    try {
      const status = await snd.getStatusAsync();
      if (!status.isLoaded) {
        await loadAndPlay(songIndex);
        return;
      }
      if (status.isPlaying) {
        await snd.pauseAsync();
      } else {
        await snd.playAsync();
      }
    } catch {}
  }, [songIndex, loadAndPlay]);

  const nextSong = useCallback(async () => {
    if (Platform.OS === "web") return;
    const next = (songIndex + 1) % SONGS.length;
    setSongIndex(next);
    AsyncStorage.setItem(SONG_KEY, String(next)).catch(() => {});
    // If currently playing, switch song immediately; otherwise just update index
    const snd = soundRef.current;
    let wasPlaying = false;
    if (snd) {
      try {
        const status = await snd.getStatusAsync();
        wasPlaying = status.isLoaded && status.isPlaying;
      } catch {}
    }
    if (wasPlaying) {
      await loadAndPlay(next);
    } else {
      await unloadSound();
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
