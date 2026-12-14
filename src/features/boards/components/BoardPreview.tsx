import { Text, View } from "react-native";
import { ProductGrid } from "@/components/products/ProductCard";
import { EditorialImage } from "@/components/common/EditorialImage";
import { useCatalog } from "@/store/catalog";
import { ui } from "@/constants/design";
import type { Board } from "../types/board";
import { BoardCanvas } from "./BoardCanvas";
export function BoardPreview({ board }: { board: Board }) {
  const { products } = useCatalog();
  const linked = products.filter((p) =>
    board.items.some((i) => i.type === "product" && i.productId === p.id),
  );
  return (
    <View style={{ gap: 18 }}>
      <Text style={ui.eyebrow}>THE COMMUNITY EDIT · LOCAL PREVIEW</Text>
      <Text style={ui.title}>{board.title}</Text>
      {!!board.coverImage && (
        <EditorialImage
          uri={board.coverImage}
          label={`${board.title} cover`}
          style={{ height: 230, borderRadius: 8 }}
        />
      )}
      <Text style={ui.body}>{board.description}</Text>
      <Text style={ui.muted}>{board.vibes.join(" · ")}</Text>
      <BoardCanvas board={board} />
      <Text style={ui.heading}>The pieces behind the mood</Text>
      <Text style={ui.muted}>
        {linked.length} sample products ·{" "}
        {board.items.filter((i) => i.type === "inspiration").length} inspiration
        images. Product images and prices are samples; retailer links open brand
        homepages.
      </Text>
      <ProductGrid products={linked} />
    </View>
  );
}
