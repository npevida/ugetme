import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Product } from "@/types/models";
import { ui } from "@/constants/design";
import { EditorialImage } from "@/components/common/EditorialImage";
import { IconButton } from "@/components/common/ui";
import { useLibrary } from "@/store/library";
export function ProductCard({
  product,
  compact = false,
}: {
  product: Product;
  compact?: boolean;
}) {
  const { saved, toggleSave } = useLibrary();
  const active = saved.some((s) => s.id === product.id && s.kind === "product");
  return (
    <View style={{ width: compact ? 166 : "48%", gap: 6 }}>
      <View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View ${product.name}`}
          onPress={() =>
            router.push({
              pathname: "/product/[id]",
              params: { id: product.id },
            })
          }
        >
          <EditorialImage
            uri={product.images[0].uri}
            label={product.images[0].alt}
            style={{ height: compact ? 210 : 230, borderRadius: 5 }}
          />
        </Pressable>
        <View style={{ position: "absolute", right: 6, top: 6 }}>
          <IconButton
            name="heart"
            label={`${active ? "Unsave" : "Save"} ${product.name}`}
            active={active}
            onPress={() => toggleSave(product.id, "product")}
          />
        </View>
      </View>
      <Text style={ui.eyebrow}>{product.brand.name.toUpperCase()}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View ${product.name}`}
        onPress={() =>
          router.push({ pathname: "/product/[id]", params: { id: product.id } })
        }
      >
        <Text style={ui.body}>{product.name}</Text>
      </Pressable>
      <Text style={ui.muted}>${product.price}</Text>
    </View>
  );
}
export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        rowGap: 24,
      }}
    >
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </View>
  );
}
