import { Text, View } from "react-native";
import { EditorialImage } from "@/components/common/EditorialImage";
import { Button } from "@/components/common/ui";
import { ui } from "@/constants/design";
import type { Product } from "@/types/models";
export function BoardSuggestionCard({
  product,
  added,
  onAdd,
  onReplace,
  onIgnore,
}: {
  product: Product;
  added?: boolean;
  onAdd(): void;
  onReplace?: () => void;
  onIgnore?: () => void;
}) {
  return (
    <View style={{ ...ui.panel, padding: 12 }}>
      <View style={ui.row}>
        <EditorialImage
          uri={product.images[0].uri}
          label={product.name}
          style={{ width: 82, height: 108, borderRadius: 5 }}
        />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={ui.eyebrow}>{product.brand.name}</Text>
          <Text style={ui.body}>{product.name}</Text>
          <Text style={ui.body}>${product.price}</Text>
          <Text style={ui.muted}>{product.retailer.name} · Sample piece</Text>
        </View>
      </View>
      <View style={ui.wrap}>
        <Button
          title={added ? "Added ✓" : "Add"}
          disabled={added}
          onPress={onAdd}
        />
        {onReplace && !added && (
          <Button title="Replace" secondary onPress={onReplace} />
        )}
        {onIgnore && <Button title="Ignore" secondary onPress={onIgnore} />}
      </View>
    </View>
  );
}
