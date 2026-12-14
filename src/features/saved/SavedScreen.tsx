import { useState } from "react";
import { Text, View } from "react-native";
import { Screen, EmptyState, FilterChip } from "@/components/common/ui";
import { BoardCard } from "@/components/boards/BoardCard";
import { ProductGrid } from "@/components/products/ProductCard";
import { ui } from "@/constants/design";
import { useLibrary } from "@/store/library";
import { useCatalog } from "@/store/catalog";
export default function SavedScreen() {
  const { boards: editorialBoards, products } = useCatalog();
  const [tab, setTab] = useState("Pieces");
  const { saved, boards } = useLibrary();
  const pieces = products.filter((p) =>
    saved.some((s) => s.id === p.id && s.kind === "product"),
  );
  const collection = [...editorialBoards, ...boards].filter((b) =>
    saved.some((s) => s.id === b.id && s.kind === "board"),
  );
  return (
    <Screen>
      <Text style={ui.eyebrow}>THE ONES YOU LOVE</Text>
      <Text style={ui.title}>Worth coming back to.</Text>
      <View style={ui.row}>
        {["Pieces", "Boards"].map((t) => (
          <FilterChip
            key={t}
            label={`${t} (${t === "Pieces" ? pieces.length : collection.length})`}
            selected={tab === t}
            onPress={() => setTab(t)}
          />
        ))}
      </View>
      {tab === "Pieces" ? (
        pieces.length ? (
          <ProductGrid products={pieces} />
        ) : (
          <EmptyState
            title="Something will catch your eye"
            message="Tap the heart on a piece to save it here."
          />
        )
      ) : collection.length ? (
        collection.map((b) => <BoardCard key={b.id} board={b} />)
      ) : (
        <EmptyState
          title="Save a little inspiration"
          message="Heart a mood board in Discover to keep it close."
        />
      )}
    </Screen>
  );
}
