import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { colors, typography, ui } from "@/constants/design";
import {
  Button,
  EmptyState,
  FilterChip,
  IconButton,
  Screen,
  SectionHeader,
} from "@/components/common/ui";
import { BoardCard, CuratorCard } from "@/components/boards/BoardCard";
import { useLibrary } from "@/store/library";
import { useCatalog } from "@/store/catalog";
export default function DiscoverScreen() {
  const { boards: localBoards } = useLibrary();
  const [category, setCategory] = useState("For You");
  const { boards, curators, loading, error, retry } = useCatalog();
  return (
    <Screen>
      <View style={{ ...ui.row, justifyContent: "space-between" }}>
        <Text
          style={{
            fontFamily: typography.display,
            fontSize: 29,
            letterSpacing: -1,
            color: colors.ink,
          }}
        >
          you get me<Text style={{ color: colors.olive }}>.</Text>
        </Text>
        <IconButton
          name="shopping-bag"
          label="Open changing room prototype"
          onPress={() => router.push("/changing-room")}
        />
      </View>
      <View style={{ gap: 12, paddingVertical: 12 }}>
        <Text style={ui.eyebrow}>A LITTLE INSPIRATION, JUST FOR YOU</Text>
        <Text style={[ui.title, { fontSize: 43, lineHeight: 49 }]}>
          Good taste.{"\n"}
          <Text style={{ fontStyle: "italic", color: colors.olive }}>
            Your kind of good.
          </Text>
        </Text>
        <Text style={ui.muted}>
          For the life you live. And the looks you love.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Find your next look with conversational search"
        onPress={() => router.push("/search")}
        style={{ ...ui.panel, ...ui.row, backgroundColor: colors.sage }}
      >
        <Text style={{ flex: 1, ...ui.body }}>
          ✧ What are you in the mood for?
        </Text>
        <Text style={ui.body}>↗</Text>
      </Pressable>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {["For You", "Everyday", "Vacation", "Work", "Going Out", "Events"].map(
          (c) => (
            <FilterChip
              key={c}
              label={c}
              selected={category === c}
              onPress={() => setCategory(c)}
            />
          ),
        )}
      </ScrollView>
      <SectionHeader
        title="A mood worth saving"
        subtitle="Considered edits. Unexpected finds. Entirely you."
      />
      {loading && <ActivityIndicator color={colors.olive} />}
      {error && (
        <>
          <EmptyState title="A moment, please" message={error} />
          <Button title="Try again" onPress={retry} />
        </>
      )}
      {[
        ...localBoards.filter(
          (b) => b.status === "published" && b.visibility === "public",
        ),
        ...boards,
      ]
        .filter((b) => category === "For You" || b.category === category)
        .map((b) => (
          <BoardCard key={b.id} board={b} />
        ))}
      <View style={{ ...ui.panel, paddingVertical: 28 }}>
        <Text style={ui.eyebrow}>BEYOND THE ALGORITHM</Text>
        <Text style={[ui.heading, { fontStyle: "italic" }]}>
          Small labels. Big feelings.
        </Text>
        <Text style={ui.muted}>
          Meet the independent minds behind your next favorite pieces.
        </Text>
      </View>
      {curators.map((c) => (
        <CuratorCard key={c.id} curator={c} />
      ))}
      <Text style={{ ...ui.muted, textAlign: "center", paddingVertical: 15 }}>
        Less scrolling. More feeling understood.
      </Text>
    </Screen>
  );
}
