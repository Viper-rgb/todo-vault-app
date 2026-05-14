import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { VaultPage } from "@/context/AppContext";

const PAGE_LABELS: Record<VaultPage, string> = {
  goals: "GOALS",
  ideas: "IDEAS",
  private: "PRIVATE NOTES",
};

interface Props {
  visible: boolean;
  page: VaultPage;
  onClose: () => void;
  onAdd: (title: string) => void;
}

export function AddVaultNoteModal({ visible, page, onClose, onAdd }: Props) {
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  const insets = useSafeAreaInsets();
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleAdd = () => {
    if (!text.trim()) {
      setError(true);
      shake();
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onAdd(text.trim());
    setText("");
    setError(false);
    onClose();
  };

  const handleClose = () => {
    setText("");
    setError(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <Pressable style={styles.overlay} onPress={handleClose}>
        <Pressable onPress={() => {}}>
          <Animated.View
            style={[
              styles.sheet,
              { paddingBottom: insets.bottom + 16 },
              { transform: [{ translateX: shakeAnim }] },
            ]}
          >
            <View style={styles.handle} />
            <Text style={styles.label}>ADD TO {PAGE_LABELS[page]}</Text>
            <TextInput
              style={[styles.input, error && styles.inputError]}
              placeholder="Enter note..."
              placeholderTextColor="#444"
              value={text}
              onChangeText={(v) => { setText(v); setError(false); }}
              autoFocus
              multiline
              numberOfLines={3}
              returnKeyType="done"
              selectionColor="#e53e3e"
            />
            {error && <Text style={styles.errorText}>Note cannot be empty</Text>}
            <View style={styles.actions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={handleClose}>
                <Feather name="x" size={18} color="#666" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
                <Feather name="check" size={18} color="#fff" />
                <Text style={styles.addBtnText}>SAVE</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.9)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#0d0d0d",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 16,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderColor: "#2a2a2a",
  },
  handle: {
    width: 36,
    height: 3,
    backgroundColor: "#333",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 20,
  },
  label: {
    color: "#555",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 2,
    marginBottom: 12,
  },
  input: {
    backgroundColor: "#0a0a0a",
    borderWidth: 1,
    borderColor: "#2a2a2a",
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    letterSpacing: 0.3,
    minHeight: 80,
    textAlignVertical: "top",
  },
  inputError: {
    borderColor: "#e53e3e",
  },
  errorText: {
    color: "#e53e3e",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 6,
    letterSpacing: 0.3,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#2a2a2a",
    alignItems: "center",
    justifyContent: "center",
  },
  addBtn: {
    flex: 3,
    height: 48,
    borderRadius: 6,
    backgroundColor: "#c0392b",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#e53e3e",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  addBtnText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.5,
  },
});
