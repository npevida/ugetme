import { ScrollView, View, Text } from "react-native";
import { ProductCard } from "@/components/products/ProductCard";
import { EmptyState } from "@/components/common/ui";
import { Product } from "@/types/models";
import { ui } from "@/constants/design";
export function SearchResults({
  products,
  title,
}: {
  products: Product[];
  title?: string;
}) {
  return (
    <View style={{ gap: 12 }}>
      {title && <Text style={ui.heading}>{title}</Text>}
      {products.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 14 }}
        >
          {products.map((p) => (
            <ProductCard key={p.id} product={p} compact />
          ))}
        </ScrollView>
      ) : (
        <EmptyState
          title="A little room to explore"
          message="No sample pieces match. Remove a filter or try a broader budget."
        />
      )}
    </View>
  );
}
