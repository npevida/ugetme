import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Screen, Button, EmptyState } from "@/components/common/ui";
import { useLibrary } from "@/store/library";
import { useCatalog } from "@/store/catalog";
import { ui } from "@/constants/design";
export default function AddToBoard() {
  const { products } = useCatalog();
  const { productId } = useLocalSearchParams<{ productId: string }>();
  const { boards, toggleBoardProduct } = useLibrary();
  const product = products.find((p) => p.id === productId);
  if (!product)
    return (
      <Screen withHeader>
        <EmptyState
          title="Choose a piece first"
          message="Open a product to add it to your collection."
        />
      </Screen>
    );
  return (
    <Screen withHeader>
      <Text style={ui.title}>Find its place.</Text>
      <Text style={ui.muted}>{product.name}</Text>
      {boards
        .filter((b) => b.owned)
        .map((b) => {
          const added = b.items.some(
            (i) => i.type === "product" && i.productId === productId,
          );
          return (
            <View key={b.id} style={{ gap: 5 }}>
              <Button
                title={`${added ? "✓ " : "＋ "}${b.title}${added ? " · Remove" : ""}`}
                secondary={!added}
                onPress={() => toggleBoardProduct(b.id, productId)}
              />
              <Text style={ui.muted}>{b.items.length} pieces</Text>
            </View>
          );
        })}
      <Button
        title="Create another board"
        secondary
        onPress={() =>
          router.push({ pathname: "/create-board", params: { productId } })
        }
      />
      <Button title="Done" onPress={() => router.back()} />
    </Screen>
  );
}
