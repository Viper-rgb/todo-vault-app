import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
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

const LONG_PRESS_DURATION = 5000;

export default function HomeScreen() {
  const { tasks, addTask, deleteTask, toggleTask, openCount } = useApp();
  const insets = useSafeAreaInsets();
  const [showModal, setShowModal] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const progressAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const counterAnim = useRef(new Animated.Value(1)).current;
  const prevCount = useRef(openCount);

  useEffect(() => {
    if (prevCount.current !== openCount) {
      Animated.sequence([
        Animated.timing(counterAnim, { toValue: 1.25, duration: 120, useNativeDriver: true }),
        Animated.spring(counterAnim, { toValue: 1, useNativeDriver: true, speed: 20 }),
      ]).start();
      prevCount.current = openCount;
    }
  }, [openCount]);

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

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <NotebookBackground height={2400}>
        <View style={styles.topSection}>
          <Pressable
            onPressIn={startHold}
            onPressOut={endHold}
            style={styles.counterPress}
          >
            <Animated.Text
              style={[styles.counter, { transform: [{ scale: counterAnim }] }]}
            >
              TOTAL OPEN: {openCount}
            </Animated.Text>
            <View style={styles.progressTrack}>
              <Animated.View
                style={[styles.progressBar, { width: progressWidth }]}
              />
            </View>
          </Pressable>

          <Text style={styles.appTitle}>todo</Text>
        </View>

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
          scrollEnabled={tasks.length > 0}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: bottomPad + 90 }}
        />
      </NotebookBackground>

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

      <AddTaskModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onAdd={addTask}
      />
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
    paddingBottom: 18,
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
    shadowColor: "#e53e3e",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 4,
  },
  appTitle: {
    color: "#aaaaaa",
    fontSize: 20,
    fontFamily: "Inter_400Regular",
    letterSpacing: 4,
    textAlign: "center",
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
    shadowColor: "#e53e3e",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 16,
    elevation: 10,
  },
});
