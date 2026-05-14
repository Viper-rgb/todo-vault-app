import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { VaultNote } from "@/context/AppContext";

interface Props {
  note: VaultNote;
  index: number;
  onDelete: () => void;
}

export function VaultNoteCard({ note, index, onDelete }: Props) {
  const deleteScale = useRef(new Animated.Value(1)).current;
  const cardOpacity = useRef(new Animated.Value(1)).current;

  const handleDelete = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.timing(cardOpacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(
      () => onDelete()
    );
  };

  return (
    <Animated.View style={[styles.card, { opacity: cardOpacity }]}>
      <View style={styles.header}>
        <Text style={styles.number}>({index + 1})</Text>
        <TouchableOpacity
          onPress={handleDelete}
          onPressIn={() =>
            Animated.spring(deleteScale, { toValue: 0.9, useNativeDriver: true, speed: 50 }).start()
          }
          onPressOut={() =>
            Animated.spring(deleteScale, { toValue: 1, useNativeDriver: true, speed: 50 }).start()
          }
          activeOpacity={0.8}
        >
          <Animated.View style={[styles.deleteBtn, { transform: [{ scale: deleteScale }] }]}>
            <Feather name="trash-2" size={14} color="#fff" />
          </Animated.View>
        </TouchableOpacity>
      </View>
      <Text style={styles.title} numberOfLines={3}>
        {note.title}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111",
    borderRadius: 6,
    padding: 12,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  number: {
    color: "#555",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    letterSpacing: 0.5,
  },
  deleteBtn: {
    width: 30,
    height: 30,
    borderRadius: 5,
    backgroundColor: "#c0392b",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#e53e3e",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 6,
    elevation: 6,
  },
  title: {
    color: "#e0e0e0",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
    letterSpacing: 0.2,
  },
});
