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
import { useVaultAudio } from "@/hooks/useVaultAudio";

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
  const glowAnim = useRef(new Animated.Value(0)).current;

  const { isPlaying, songLabel, togglePlay, nextSong, isWebUnsupported } =
    useVaultAudio();

  // Pulse glow when playing
  React.useEffect(() => {
    if (isPlaying) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0.3,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      glowAnim.stopAnimation();
      Animated.timing(glowAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isPlaying]);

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
      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.title}>secure vault</Text>

        {/* Music player — hidden on web */}
        {!isWebUnsupported && (
          <View style={styles.player}>
            <Animated.View
              style={[styles.glowDot, { opacity: glowAnim }]}
            />
            <Text style={styles.songLabel}>{songLabel}</Text>

            <TouchableOpacity
              style={styles.playerBtn}
              onPress={() => {
                if (Platform.OS !== "web")
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                togglePlay();
              }}
              activeOpacity={0.7}
            >
              <Feather
                name={isPlaying ? "pause" : "play"}
                size={14}
                color={isPlaying ? "#c0392b" : "#666"}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.playerBtn}
              onPress={() => {
                if (Platform.OS !== "web")
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                nextSong();
              }}
              activeOpacity={0.7}
            >
              <Feather name="skip-forward" size={14} color="#666" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* ── Tabs ── */}
      <View style={styles.tabs}>
        {PAGES.map((p, i) => (
          <TouchableOpacity
            key={p.key}
            style={[styles.tab, activeTab === p.key && styles.tabActive]}
            onPress={() => handleTabPress(p.key, i)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === p.key && styles.tabTextActive,
              ]}
            >
              {p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Page content ── */}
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
              scrollEnabled={!!vaultNotes[page.key].length}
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

      {/* ── FAB ── */}
      <TouchableOpacity
        style={[
          styles.fab,
          { bottom: (Platform.OS === "web" ? 34 : insets.bottom) + 20 },
        ]}
        onPress={() => {
          if (Platform.OS !== "web")
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#1a1a1a",
    gap: 10,
  },
  title: {
    color: "#fff",
    fontSize: 22,
    fontFamily: "Inter_400Regular",
    letterSpacing: 2,
    textAlign: "center",
  },
  player: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  glowDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#c0392b",
  },
  songLabel: {
    color: "#444",
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 2,
    minWidth: 58,
    textAlign: "right",
  },
  playerBtn: {
    width: 30,
    height: 30,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#222",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0d0d0d",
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
    elevation: 10,
  },
});
