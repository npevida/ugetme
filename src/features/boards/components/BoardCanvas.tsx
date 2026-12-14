import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { EditorialImage } from "@/components/common/EditorialImage";
import { EmptyState } from "@/components/common/ui";
import { useCatalog } from "@/store/catalog";
import { colors, ui } from "@/constants/design";
import type { Board } from "../types/board";
function placement(index: number, count: number, style: Board["layoutStyle"]) {
  if (style === "grid")
    return {
      x: (index % 2) * 0.51,
      y: Math.floor(index / 2) * 0.66,
      w: 0.49,
      h: 0.64,
      rotation: 0,
    };
  if (style === "hero")
    return index === 0
      ? { x: 0, y: 0, w: 1, h: 0.85, rotation: 0 }
      : {
          x: ((index - 1) % 3) * 0.34,
          y: 0.87 + Math.floor((index - 1) / 3) * 0.48,
          w: 0.32,
          h: 0.46,
          rotation: 0,
        };
  if (style === "outfit") {
    const n = index % 4;
    return {
      x: n ? 0.53 : 0,
      y: Math.floor(index / 4) * 1.2 + (n ? (n - 1) * 0.39 : 0),
      w: n ? 0.47 : 0.5,
      h: n ? 0.37 : 1.15,
      rotation: 0,
    };
  }
  if (style === "scrapbook")
    return {
      x: index % 2 ? 0.53 : 0.035,
      y: Math.floor(index / 2) * 0.7 + (index % 2 ? 0.07 : 0.025),
      w: 0.43,
      h: 0.61,
      rotation: index % 2 ? 4 : -3,
    };
  const n = index % 3;
  return {
    x: n ? 0.59 : 0,
    y: Math.floor(index / 3) * 0.93 + (n === 2 ? 0.46 : 0),
    w: n ? 0.41 : count === 1 ? 1 : 0.57,
    h: n ? 0.44 : 0.9,
    rotation: 0,
  };
}
export function BoardCanvas({
  board,
  compact = false,
  interactive = false,
}: {
  board: Board;
  compact?: boolean;
  interactive?: boolean;
}) {
  const { products } = useCatalog();
  const [width, setWidth] = useState(320);
  const items = compact ? board.items.slice(0, 6) : board.items;
  if (!items.length)
    return (
      <EmptyState
        title="A little room to imagine."
        message="Start with a piece, a photo, or a feeling. We’ll help bring it together."
      />
    );
  const positions = items.map((_, i) =>
    placement(i, items.length, board.layoutStyle),
  );
  const extent = Math.max(...positions.map((p) => p.y + p.h)) + 0.03;
  const scale = compact ? Math.min(width, 340 / extent) : width;
  return (
    <View
      accessibilityLabel={`${board.title}, ${board.layoutStyle} layout`}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        backgroundColor: colors.paper,
        borderRadius: 8,
        height: extent * scale + 12,
        overflow: "hidden",
      }}
    >
      {items.map((item, index) => {
        const product =
          item.type === "product"
            ? products.find((p) => p.id === item.productId)
            : undefined;
        const uri =
          item.type === "inspiration" ? item.imageUri : product?.images[0]?.uri;
        const label =
          item.type === "inspiration"
            ? (item.label ?? "Inspiration")
            : (product?.name ?? "Unavailable product");
        const p = positions[index];
        return (
          <Pressable
            key={item.id}
            disabled={!interactive || !product}
            accessibilityRole={interactive && product ? "button" : undefined}
            accessibilityLabel={label}
            onPress={() =>
              product &&
              router.push({
                pathname: "/product/[id]",
                params: { id: product.id },
              })
            }
            style={{
              position: "absolute",
              left: (width - scale) / 2 + p.x * scale,
              top: p.y * scale + 6,
              width: p.w * scale,
              height: p.h * scale,
              backgroundColor: colors.white,
              padding: board.layoutStyle === "scrapbook" ? 6 : 0,
              transform: [{ rotate: `${p.rotation}deg` }],
            }}
          >
            {uri && (
              <EditorialImage uri={uri} label={label} style={{ flex: 1 }} />
            )}
            <View
              style={{
                backgroundColor: colors.cream,
                padding: compact ? 4 : 7,
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  ...ui.muted,
                  fontSize: compact ? 9 : 11,
                  lineHeight: compact ? 12 : 15,
                  color:
                    item.type === "inspiration" ? colors.olive : colors.ink,
                }}
              >
                {product
                  ? `${product.brand.name} · $${product.price}`
                  : "INSPIRATION"}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
