import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AddVaultNoteModal } from "@/components/AddVaultNoteModal";
import { VaultNoteCard } from "@/components/VaultNoteCard";
import { useApp, VaultPage } from "@/context/AppContext";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const PAGES: { key: VaultPage; label: string }[] = [
  { key: "goals", label: "GOALS" },
  { key: "ideas", label: "IDEAS" },
  { key: "private", label: "PRIVATE" },
];

export default function VaultScreen() {
  const { vaultNotes, addVaultNote, deleteVaultNote } = useApp();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<VaultPage>("goals");
  const [showModal, setShowModal] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const handleTabPress = (key: VaultPage, idx: number) => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    setActiveTab(key);
    scrollRef.current?.scrollTo({ x: idx * SCREEN_WIDTH, animated: true });
  };

  const handleScroll = (e: any) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / SCREEN_WIDTH);
    const clampedIdx = Math.max(0, Math.min(PAGES.length - 1, idx));
    if (PAGES[clampedIdx]) setActiveTab(PAGES[clampedIdx].key);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Text style={styles.title}>secure vault</Text>
      </View>

      <View style={styles.tabs}>
        {PAGES.map((p, i) => (
          <TouchableOpacity
            key={p.key}
            style={[styles.tab, activeTab === p.key && styles.tabActive]}
            onPress={() => handleTabPress(p.key, i)}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, activeTab === p.key && styles.tabTextActive]}>
              {p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        style={styles.pageScroll}
      >
        {PAGES.map((page) => (
          <View key={page.key} style={[styles.page, { width: SCREEN_WIDTH }]}>
            <FlatList
              data={vaultNotes[page.key]}
              keyExtractor={(item) => item.id}
              numColumns={2}
              columnWrapperStyle={styles.noteGrid}
              contentContainerStyle={styles.noteList}
              showsVerticalScrollIndicator={false}
              scrollEnabled={vaultNotes[page.key].length > 0}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Feather name="lock" size={28} color="#333" />
                  <Text style={styles.emptyText}>Nothing stored</Text>
                </View>
              }
              renderItem={({ item, index }) => (
                <View style={styles.noteCardWrap}>
                  <VaultNoteCard
                    note={item}
                    index={index}
                    onDelete={() => deleteVaultNote(page.key, item.id)}
                  />
                </View>
              )}
            />
          </View>
        ))}
      </ScrollView>

      <TouchableOpacity
        style={[styles.fab, { bottom: (Platform.OS === "web" ? 34 : insets.bottom) + 20 }]}
        onPress={() => {
          if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setShowModal(true);
        }}
        activeOpacity={0.85}
      >
        <Feather name="plus" size={22} color="#fff" />
      </TouchableOpacity>

      <AddVaultNoteModal
        visible={showModal}
        page={activeTab}
        onClose={() => setShowModal(false)}
        onAdd={(title) => addVaultNote(activeTab, title)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#1a1a1a",
  },
  title: {
    color: "#fff",
    fontSize: 22,
    fontFamily: "Inter_400Regular",
    letterSpacing: 2,
    textAlign: "center",
  },
  tabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#1e1e1e",
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: "#c0392b",
  },
  tabText: {
    color: "#555",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.5,
  },
  tabTextActive: {
    color: "#fff",
  },
  pageScroll: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  noteList: {
    padding: 12,
    paddingBottom: 100,
  },
  noteGrid: {
    gap: 10,
    marginBottom: 10,
  },
  noteCardWrap: {
    flex: 1,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyText: {
    color: "#333",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    letterSpacing: 1,
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#c0392b",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#e53e3e",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 14,
    elevation: 10,
  },
});
