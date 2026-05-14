import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AddTaskModal } from "@/components/AddTaskModal";
import { NotebookBackground } from "@/components/NotebookBackground";
import { TaskTile } from "@/components/TaskTile";
import { useApp } from "@/context/AppContext";
import { formatDuration, useProductivity } from "@/hooks/useProductivity";

const LONG_PRESS_DURATION = 5000;

export default function HomeScreen() {
  const { tasks, addTask, deleteTask, toggleTask, openCount } = useApp();
  const {
    distractionCount,
    focusActive,
    focusSeconds,
    longestFocusSeconds,
    popup,
    startFocus,
    stopFocus,
    resetDistractions,
    dismissPopup,
  } = useProductivity();

  const insets = useSafeAreaInsets();
  const [showModal, setShowModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const progressAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const counterAnim = useRef(new Animated.Value(1)).current;
  const prevCount = useRef(openCount);
  const popupOpacity = useRef(new Animated.Value(0)).current;
  const resetOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (prevCount.current !== openCount) {
      Animated.sequence([
        Animated.timing(counterAnim, { toValue: 1.25, duration: 120, useNativeDriver: true }),
        Animated.spring(counterAnim, { toValue: 1, useNativeDriver: true, speed: 20 }),
      ]).start();
      prevCount.current = openCount;
    }
  }, [openCount]);

  // Fade in productivity popups
  useEffect(() => {
    if (popup) {
      popupOpacity.setValue(0);
      Animated.timing(popupOpacity, { toValue: 1, duration: 250, useNativeDriver: true }).start();
    }
  }, [popup]);

  // Fade in reset confirm
  useEffect(() => {
    if (showResetConfirm) {
      resetOpacity.setValue(0);
      Animated.timing(resetOpacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    }
  }, [showResetConfirm]);

  const startHold = () => {
    progressAnim.setValue(0);
    progressAnimation.current = Animated.timing(progressAnim, {
      toValue: 1,
      duration: LONG_PRESS_DURATION,
      useNativeDriver: false,
    });
    progressAnimation.current.start();
    pressTimer.current = setTimeout(() => {
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      progressAnim.setValue(0);
      router.push("/vault");
    }, LONG_PRESS_DURATION);
  };

  const endHold = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    progressAnimation.current?.stop();
    Animated.timing(progressAnim, { toValue: 0, duration: 200, useNativeDriver: false }).start();
  };

  const handleReset = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    resetDistractions();
    setShowResetConfirm(false);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  const popupMessage = popup === "drifted" ? "You drifted away." : "Focus broken.";

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <NotebookBackground height={2400}>
        {/* ── Header ── */}
        <View style={styles.topSection}>
          <Pressable onPressIn={startHold} onPressOut={endHold} style={styles.counterPress}>
            <Animated.Text style={[styles.counter, { transform: [{ scale: counterAnim }] }]}>
              TOTAL OPEN: {openCount}
            </Animated.Text>
            <View style={styles.progressTrack}>
              <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
            </View>
          </Pressable>

          <Text style={styles.appTitle}>todo</Text>

          {/* Stats row — DISTRACTIONS with reset button */}
          <View style={styles.statsRow}>
            <View style={styles.distractionGroup}>
              <Text style={styles.statLabel}>
                DISTRACTIONS:{" "}
                <Text style={styles.statValue}>{distractionCount}</Text>
              </Text>
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={() => {
                  if (Platform.OS !== "web") Haptics.selectionAsync();
                  setShowResetConfirm(true);
                }}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="rotate-ccw" size={9} color="#c0392b" />
              </TouchableOpacity>
            </View>

            {longestFocusSeconds > 0 && (
              <Text style={styles.statLabel}>
                BEST:{" "}
                <Text style={styles.statValue}>{formatDuration(longestFocusSeconds)}</Text>
              </Text>
            )}
          </View>

          {/* Focus mode row */}
          <View style={styles.focusRow}>
            {focusActive ? (
              <>
                <Text style={styles.focusTimer}>{formatDuration(focusSeconds)}</Text>
                <TouchableOpacity
                  style={styles.focusStopBtn}
                  onPress={() => {
                    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    stopFocus();
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.focusStopText}>END SESSION</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                onPress={() => {
                  if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  startFocus();
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.focusStartText}>ENTER FOCUS MODE</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* ── Task list ── */}
        <FlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TaskTile
              task={item}
              onToggle={() => toggleTask(item.id)}
              onDelete={() => deleteTask(item.id)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="edit-3" size={26} color="#2a2a2a" />
              <Text style={styles.emptyText}>No tasks yet</Text>
            </View>
          }
          scrollEnabled={!!tasks.length}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: bottomPad + 90 }}
        />
      </NotebookBackground>

      {/* ── FAB ── */}
      <TouchableOpacity
        style={[styles.fab, { bottom: bottomPad + 20 }]}
        onPress={() => {
          if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setShowModal(true);
        }}
        activeOpacity={0.85}
      >
        <Feather name="plus" size={24} color="#fff" />
      </TouchableOpacity>

      <AddTaskModal visible={showModal} onClose={() => setShowModal(false)} onAdd={addTask} />

      {/* ── Productivity popup (drifted / broken) ── */}
      <Modal
        visible={!!popup}
        transparent
        animationType="none"
        onRequestClose={dismissPopup}
      >
        <Pressable style={styles.overlay} onPress={dismissPopup}>
          <Pressable onPress={() => {}}>
            <Animated.View style={[styles.popupCard, { opacity: popupOpacity }]}>
              <Text style={styles.popupIcon}>{popup === "drifted" ? "◈" : "◉"}</Text>
              <Text style={styles.popupMessage}>{popupMessage}</Text>
              <TouchableOpacity style={styles.dismissBtn} onPress={dismissPopup} activeOpacity={0.7}>
                <Text style={styles.dismissText}>DISMISS</Text>
              </TouchableOpacity>
            </Animated.View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── Reset confirmation popup ── */}
      <Modal
        visible={showResetConfirm}
        transparent
        animationType="none"
        onRequestClose={() => setShowResetConfirm(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setShowResetConfirm(false)}>
          <Pressable onPress={() => {}}>
            <Animated.View style={[styles.popupCard, { opacity: resetOpacity }]}>
              <Text style={styles.popupMessage}>Reset distraction stats?</Text>
              <View style={styles.confirmRow}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setShowResetConfirm(false)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelText}>CANCEL</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmResetBtn}
                  onPress={handleReset}
                  activeOpacity={0.7}
                >
                  <Text style={styles.confirmResetText}>RESET</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  topSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#1e1e1e",
  },
  counterPress: {
    alignItems: "center",
    marginBottom: 10,
  },
  counter: {
    color: "#ffffff",
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
  },
  progressTrack: {
    marginTop: 8,
    width: "60%",
    height: 2,
    backgroundColor: "#1e1e1e",
    borderRadius: 1,
    overflow: "hidden",
  },
  progressBar: {
    height: 2,
    backgroundColor: "#c0392b",
  },
  appTitle: {
    color: "#aaaaaa",
    fontSize: 20,
    fontFamily: "Inter_400Regular",
    letterSpacing: 4,
    textAlign: "center",
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 20,
    marginBottom: 10,
  },
  distractionGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statLabel: {
    color: "#444",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
  },
  statValue: {
    color: "#c0392b",
    fontFamily: "Inter_700Bold",
  },
  resetBtn: {
    width: 18,
    height: 18,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: "#c0392b",
    alignItems: "center",
    justifyContent: "center",
  },
  focusRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 14,
    minHeight: 28,
  },
  focusStartText: {
    color: "#3a3a3a",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.5,
    borderBottomWidth: 1,
    borderBottomColor: "#2a2a2a",
    paddingBottom: 1,
  },
  focusTimer: {
    color: "#c0392b",
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    letterSpacing: 2,
  },
  focusStopBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#2a2a2a",
    borderRadius: 4,
  },
  focusStopText: {
    color: "#555",
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.5,
  },
  empty: {
    alignItems: "center",
    paddingTop: 80,
    gap: 14,
  },
  emptyText: {
    color: "#2a2a2a",
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    letterSpacing: 1.5,
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#c0392b",
    alignItems: "center",
    justifyContent: "center",
    elevation: 10,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.78)",
    alignItems: "center",
    justifyContent: "center",
  },
  popupCard: {
    backgroundColor: "#0f0f0f",
    borderWidth: 1,
    borderColor: "#2a2a2a",
    borderRadius: 8,
    paddingVertical: 32,
    paddingHorizontal: 40,
    alignItems: "center",
    gap: 16,
    minWidth: 230,
  },
  popupIcon: {
    color: "#c0392b",
    fontSize: 22,
  },
  popupMessage: {
    color: "#e0e0e0",
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    letterSpacing: 0.4,
    textAlign: "center",
  },
  dismissBtn: {
    paddingVertical: 7,
    paddingHorizontal: 22,
    borderWidth: 1,
    borderColor: "#2a2a2a",
    borderRadius: 4,
  },
  dismissText: {
    color: "#555",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.5,
  },
  confirmRow: {
    flexDirection: "row",
    gap: 10,
  },
  cancelBtn: {
    paddingVertical: 7,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: "#2a2a2a",
    borderRadius: 4,
  },
  cancelText: {
    color: "#555",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.5,
  },
  confirmResetBtn: {
    paddingVertical: 7,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: "#c0392b",
    borderRadius: 4,
    backgroundColor: "rgba(192,57,43,0.12)",
  },
  confirmResetText: {
    color: "#c0392b",
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.5,
  },
});
