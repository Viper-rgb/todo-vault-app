import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef } from "react";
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

interface Props {
  task: Task;
  onToggle: () => void;
  onDelete: () => void;
}

export function TaskTile({ task, onToggle, onDelete }: Props) {
  const deleteScale = useRef(new Animated.Value(1)).current;
  const rowOpacity = useRef(new Animated.Value(1)).current;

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
    Animated.spring(deleteScale, {
      toValue: 0.92,
      useNativeDriver: true,
      speed: 50,
    }).start();
  };

  const handleDeleteOut = () => {
    Animated.spring(deleteScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
    }).start();
  };

  return (
    <Animated.View style={[styles.row, { opacity: rowOpacity }]}>
      <Pressable style={styles.checkRow} onPress={handleToggle}>
        <View style={[styles.checkbox, task.completed && styles.checkboxDone]}>
          {task.completed && <Feather name="check" size={12} color="#fff" />}
        </View>
        <Text
          style={[styles.title, task.completed && styles.titleDone]}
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#1e1e1e",
    minHeight: 56,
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
    color: "#f0f0f0",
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
    shadowColor: "#e53e3e",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 8,
    elevation: 8,
  },
});
