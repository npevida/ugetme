import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/common/ui";
import { EditorialImage } from "@/components/common/EditorialImage";
import { useCatalog } from "@/store/catalog";
import { ui } from "@/constants/design";
import type { BoardItem } from "../types/board";
export function BoardItemCard({
  item,
  onRemove,
}: {
  item: BoardItem;
  onRemove(): void;
}) {
  const { products } = useCatalog();
  const [confirm, setConfirm] = useState(false);
  const product =
    item.type === "product"
      ? products.find((p) => p.id === item.productId)
      : undefined;
  const name =
    item.type === "inspiration"
      ? (item.label ?? "Inspiration")
      : (product?.name ?? "Unavailable product");
  const uri =
    item.type === "inspiration" ? item.imageUri : product?.images[0]?.uri;
  return (
    <View style={{ ...ui.panel, padding: 12 }}>
      <View style={ui.row}>
        {!!uri && (
          <EditorialImage
            uri={uri}
            label={name}
            style={{ width: 68, height: 86, borderRadius: 4 }}
          />
        )}
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={ui.eyebrow}>
            {item.type === "inspiration"
              ? "INSPIRATION · NOT SHOPPABLE"
              : (product?.brand.name ?? "PRODUCT UNAVAILABLE")}
          </Text>
          <Text style={ui.body}>{name}</Text>
          {product && (
            <Text style={ui.muted}>
              ${product.price} · {product.retailer.name} · Sample
            </Text>
          )}
        </View>
      </View>
      {confirm ? (
        <>
          <Text style={ui.muted}>
            Remove this {item.type === "inspiration" ? "image" : "piece"} from
            the board?
          </Text>
          <View style={ui.wrap}>
            <Button title="Confirm removal" secondary onPress={onRemove} />
            <Button
              title="Keep it"
              secondary
              onPress={() => setConfirm(false)}
            />
          </View>
        </>
      ) : (
        <Button title="Remove" secondary onPress={() => setConfirm(true)} />
      )}
    </View>
  );
}
