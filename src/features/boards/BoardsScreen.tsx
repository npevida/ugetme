import { Text, View } from "react-native";
import { router } from "expo-router";
import { Screen, Button } from "@/components/common/ui";
import { BoardCard } from "@/components/boards/BoardCard";
import { ui } from "@/constants/design";
import { useLibrary } from "@/store/library";
export default function BoardsScreen() {
  const { boards } = useLibrary();
  return (
    <Screen>
      <Text style={ui.eyebrow}>COLLECT WHAT MOVES YOU</Text>
      <Text style={ui.title}>Your style space.</Text>
      <Text style={ui.muted}>
        A thought, a feeling, a whole new wardrobe. Make room for what you love.
      </Text>
      <Button
        title="＋ Create a board"
        onPress={() => router.push("/create-board")}
      />
      <View style={{ gap: 28 }}>
        {boards.map((b) => (
          <BoardCard key={b.id} board={b} />
        ))}
      </View>
    </Screen>
  );
}
