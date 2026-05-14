import { Audio, AVPlaybackStatus } from "expo-av";
import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

const TRACK = require("@/assets/audio/song1.mp3");

export function useVaultAudio() {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const mountedRef = useRef(true);

  // Configure audio mode once on mount
  useEffect(() => {
    mountedRef.current = true;

    if (Platform.OS !== "web") {
      Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: false,
      })
        .then(() => console.log("[Audio] mode set"))
        .catch((e) => console.warn("[Audio] setAudioModeAsync:", e));
    }

    // Cleanup: stop and unload when leaving vault
    return () => {
      mountedRef.current = false;
      const snd = soundRef.current;
      if (snd) {
        soundRef.current = null;
        snd
          .stopAsync()
          .then(() => snd.unloadAsync())
          .then(() => console.log("[Audio] unloaded on unmount"))
          .catch((e) => console.warn("[Audio] cleanup error:", e));
      }
    };
  }, []);

  const onStatus = (status: AVPlaybackStatus) => {
    if (!mountedRef.current) return;
    if (status.isLoaded) {
      setIsPlaying(status.isPlaying);
    } else {
      setIsPlaying(false);
    }
  };

  const togglePlay = async () => {
    if (Platform.OS === "web") return;

    try {
      if (!soundRef.current) {
        // ── First press: load the track and start playing ──
        console.log("[Audio] loading track...");
        const { sound } = await Audio.Sound.createAsync(
          TRACK,
          { shouldPlay: true, isLooping: true, volume: 1.0, isMuted: false },
          onStatus
        );
        if (!mountedRef.current) {
          await sound.unloadAsync();
          return;
        }
        soundRef.current = sound;
        console.log("[Audio] playing");
        return;
      }

      // ── Sound already loaded: toggle pause / resume ──
      const status = await soundRef.current.getStatusAsync();
      if (!status.isLoaded) {
        console.warn("[Audio] status not loaded — reloading");
        await soundRef.current.unloadAsync();
        soundRef.current = null;
        await togglePlay(); // retry once
        return;
      }

      if (status.isPlaying) {
        console.log("[Audio] pausing");
        await soundRef.current.pauseAsync();
      } else {
        console.log("[Audio] resuming");
        await soundRef.current.playAsync();
      }
    } catch (e) {
      console.error("[Audio] togglePlay error:", e);
    }
  };

  return {
    isPlaying,
    togglePlay,
    isWebUnsupported: Platform.OS === "web",
  };
}
