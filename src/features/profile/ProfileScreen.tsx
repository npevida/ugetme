import { BoardCard } from "@/components/boards/BoardCard";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { Button, Screen, SectionHeader } from "@/components/common/ui";
import { colors, ui } from "@/constants/design";
import { tasteProfile, user } from "@/data/catalog";
import { useLibrary } from "@/store/library";
export default function ProfileScreen() {
  const { boards, saved, following } = useLibrary();
  return (
    <Screen>
      <Text style={ui.eyebrow}>HELLO, {user.name.toUpperCase()}</Text>
      <Text style={ui.title}>Your style,{"\n"}understood.</Text>
      <Text style={ui.muted}>An evolving portrait of what makes you, you.</Text>
      <View style={{ ...ui.panel, ...ui.row, justifyContent: "space-between" }}>
        {[
          [boards.length, "boards"],
          [saved.filter((s) => s.kind === "product").length, "saved pieces"],
          [following.length, "following"],
        ].map(([n, label]) => (
          <View key={label} style={{ alignItems: "center", gap: 5 }}>
            <Text style={ui.heading}>{n}</Text>
            <Text style={ui.muted}>{label}</Text>
          </View>
        ))}
      </View>
      <SectionHeader
        title="The shape of your taste"
        subtitle="Sample profile · personalization arrives in a future phase."
      />
      {tasteProfile.dimensions.map((d) => (
        <View key={d.name} style={{ gap: 8 }}>
          <Text style={ui.body}>{d.name}</Text>
          <View
            accessibilityLabel={`${d.name}: ${d.score} percent sample affinity`}
            style={{
              height: 5,
              backgroundColor: colors.paper,
              borderRadius: 4,
            }}
          >
            <View
              style={{
                width: `${d.score}%`,
                height: 5,
                backgroundColor: colors.olive,
                borderRadius: 4,
              }}
            />
          </View>
        </View>
      ))}
      <View style={ui.panel}>
        <Text style={ui.heading}>A space to imagine.</Text>
        <Text style={ui.muted}>
          Bring your own photo to our changing room prototype.
        </Text>
        <Button
          title="Visit the changing room"
          onPress={() => router.push("/changing-room")}
        />
      </View>
      {boards
        .filter(
          (b) =>
            b.status === "published" &&
            b.visibility === "public" &&
            b.showOnProfile,
        )
        .map((b) => (
          <BoardCard key={b.id} board={b} />
        ))}
      <Button
        title="Settings & app information"
        secondary
        onPress={() => router.push("/settings")}
      />
    </Screen>
  );
}
