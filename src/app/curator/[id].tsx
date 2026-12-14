import { Text } from "react-native";
import { useLocalSearchParams } from "expo-router";
import {
  Screen,
  Button,
  EmptyState,
  SectionHeader,
} from "@/components/common/ui";
import { EditorialImage } from "@/components/common/EditorialImage";
import { BoardCard } from "@/components/boards/BoardCard";
import { ProductGrid } from "@/components/products/ProductCard";
import { useCatalog } from "@/store/catalog";
import { useLibrary } from "@/store/library";
import { ui } from "@/constants/design";
export default function CuratorDetail() {
  const { curators, boards: editorialBoards, products } = useCatalog();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { following, toggleFollow } = useLibrary();
  const curator = curators.find((c) => c.id === id);
  if (!curator)
    return (
      <Screen withHeader>
        <EmptyState
          title="Curator not found"
          message="Browse the independent edits in Discover."
        />
      </Screen>
    );
  const boards = editorialBoards.filter((b) => b.curatorId === id);
  const followed = following.includes(id);
  return (
    <Screen withHeader>
      <EditorialImage
        uri={curator.avatar}
        label={curator.name}
        style={{ width: 90, height: 90, borderRadius: 45 }}
      />
      <Text style={ui.eyebrow}>{curator.handle}</Text>
      <Text style={ui.title}>{curator.name}</Text>
      <Text style={ui.body}>{curator.bio}</Text>
      <Text style={ui.muted}>
        {(curator.followers + (followed ? 1 : 0)).toLocaleString()} followers
      </Text>
      <Button
        title={followed ? "Following · Unfollow" : "Follow this perspective"}
        onPress={() => toggleFollow(id)}
      />
      <SectionHeader title="A world of their own" />
      {boards.map((b) => (
        <BoardCard key={b.id} board={b} />
      ))}
      <SectionHeader title="The shoppable storefront" />
      <ProductGrid
        products={products.filter((p) =>
          boards.some((b) =>
            b.items.some((i) => i.type === "product" && i.productId === p.id),
          ),
        )}
      />
    </Screen>
  );
}
