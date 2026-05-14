import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Task } from "@/context/AppContext";

function formatCompletedAt(ts: number): string {
  const d = new Date(ts);
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, "0");
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `Completed at: ${h12}:${m} ${ampm}`;
}

function getTaskAge(task: Task): number {
  // ms since last interaction (or creation)
  const ref = task.lastInteractedAt ?? task.createdAt;
  return Date.now() - ref;
}

function formatAge(ms: number): string {
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return "Last active: just now";
  if (mins < 60) return `Last active: ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Last active: ${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `Ignored for ${days} day${days !== 1 ? "s" : ""}`;
}

function getAgeColor(ms: number): string {
  const days = ms / 86_400_000;
  if (days >= 3) return "#7a2020"; // dark red
  if (days >= 1) return "#666666"; // grey
  return "#f0f0f0"; // white
}

interface Props {
  task: Task;
  onToggle: () => void;
  onDelete: () => void;
}

export function TaskTile({ task, onToggle, onDelete }: Props) {
  const deleteScale = useRef(new Animated.Value(1)).current;
  const rowOpacity = useRef(new Animated.Value(1)).current;
  const timestampOpacity = useRef(new Animated.Value(task.completedAt ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(timestampOpacity, {
      toValue: task.completedAt ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [task.completedAt]);

  const handleDelete = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.parallel([
      Animated.timing(rowOpacity, { toValue: 0, duration: 220, useNativeDriver: true }),
      Animated.timing(deleteScale, { toValue: 1.15, duration: 100, useNativeDriver: true }),
    ]).start(() => onDelete());
  };

  const handleToggle = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    onToggle();
  };

  const handleDeleteIn = () => {
    Animated.spring(deleteScale, { toValue: 0.92, useNativeDriver: true, speed: 50 }).start();
  };

  const handleDeleteOut = () => {
    Animated.spring(deleteScale, { toValue: 1, useNativeDriver: true, speed: 50 }).start();
  };

  // Activity info — only for incomplete tasks
  const ageParts = !task.completed
    ? (() => {
        const ms = getTaskAge(task);
        return { label: formatAge(ms), color: getAgeColor(ms) };
      })()
    : null;

  return (
    <Animated.View style={[styles.wrapper, { opacity: rowOpacity }]}>
      <View style={styles.row}>
        <Pressable style={styles.checkRow} onPress={handleToggle}>
          <View style={[styles.checkbox, task.completed && styles.checkboxDone]}>
            {task.completed && <Feather name="check" size={12} color="#fff" />}
          </View>
          <Text
            style={[
              styles.title,
              task.completed && styles.titleDone,
              !task.completed && ageParts ? { color: ageParts.color } : undefined,
            ]}
            numberOfLines={2}
          >
            {task.title}
          </Text>
        </Pressable>

        <TouchableOpacity
          onPress={handleDelete}
          onPressIn={handleDeleteIn}
          onPressOut={handleDeleteOut}
          activeOpacity={0.8}
          style={styles.deleteTouchable}
        >
          <Animated.View style={[styles.deleteBtn, { transform: [{ scale: deleteScale }] }]}>
            <Feather name="trash-2" size={15} color="#fff" />
          </Animated.View>
        </TouchableOpacity>
      </View>

      {/* Completed timestamp */}
      <Animated.View style={[styles.subRow, { opacity: timestampOpacity }]}>
        {task.completedAt != null && (
          <Text style={styles.timestamp}>{formatCompletedAt(task.completedAt)}</Text>
        )}
      </Animated.View>

      {/* Activity label for incomplete tasks */}
      {!task.completed && ageParts && (
        <View style={styles.subRow}>
          <Text style={[styles.activityLabel, { color: ageParts.color === "#f0f0f0" ? "#444" : ageParts.color }]}>
            {ageParts.label}
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: 1,
    borderBottomColor: "#1e1e1e",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  subRow: {
    paddingHorizontal: 48,
    paddingBottom: 9,
    marginTop: -6,
  },
  timestamp: {
    color: "#444",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    letterSpacing: 0.4,
  },
  activityLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    letterSpacing: 0.4,
  },
  checkRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1.5,
    borderColor: "#444",
    borderRadius: 3,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  checkboxDone: {
    backgroundColor: "#2d6a2d",
    borderColor: "#2d6a2d",
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    letterSpacing: 0.2,
  },
  titleDone: {
    color: "#555",
    textDecorationLine: "line-through",
  },
  deleteTouchable: {
    padding: 4,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: "#c0392b",
    alignItems: "center",
    justifyContent: "center",
    elevation: 8,
  },
});
