import { useState } from "react";
import {
  Alert,
  Linking,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Button,
  EmptyState,
  FilterChip,
  SectionHeader,
} from "@/components/common/ui";
import { EditorialImage } from "@/components/common/EditorialImage";
import { ProductCard } from "@/components/products/ProductCard";
import { useCatalog } from "@/store/catalog";
import { useLibrary } from "@/store/library";
import { ui } from "@/constants/design";
export default function ProductDetail() {
  const { products } = useCatalog();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const [size, setSize] = useState<string>();
  const [color, setColor] = useState<string>();
  const [page, setPage] = useState(0);
  const { saved, toggleSave } = useLibrary();
  const product = products.find((p) => p.id === id);
  if (!product)
    return (
      <SafeAreaView style={ui.page}>
        <EmptyState
          title="Piece not found"
          message="Discover the rest of the edit."
        />
        <Button title="Discover" onPress={() => router.replace("/")} />
      </SafeAreaView>
    );
  const active = saved.some((s) => s.id === id && s.kind === "product");
  const imageWidth = width - 44;
  async function openRetailer() {
    try {
      await Linking.openURL(product!.retailer.url);
    } catch {
      Alert.alert(
        "Unable to open retailer",
        "Please try again when your browser is available.",
      );
    }
  }
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView contentContainerStyle={ui.content}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) =>
            setPage(Math.round(e.nativeEvent.contentOffset.x / imageWidth))
          }
        >
          {product.images.map((im, i) => (
            <EditorialImage
              key={i}
              uri={im.uri}
              label={im.alt}
              style={{
                width: imageWidth,
                height: Math.min(width * 1.25, 530),
                borderRadius: 6,
              }}
            />
          ))}
        </ScrollView>
        <Text style={{ ...ui.muted, textAlign: "center" }}>
          {page + 1} / {product.images.length} · Editorial reference images
        </Text>
        <Text style={ui.eyebrow}>{product.brand.name.toUpperCase()}</Text>
        <Text style={ui.title}>{product.name}</Text>
        <Text style={ui.heading}>${product.price} USD</Text>
        <SectionHeader
          title="Find your fit"
          subtitle={
            size
              ? `Selected size: ${size}`
              : "Choose a size to imagine your look"
          }
        />
        <View style={ui.wrap}>
          {product.sizes.map((s) => (
            <FilterChip
              key={s}
              label={s}
              selected={size === s}
              onPress={() => setSize(s)}
            />
          ))}
        </View>
        <Text style={ui.body}>Color · {color ?? product.colors[0]}</Text>
        <View style={ui.wrap}>
          {product.colors.map((c) => (
            <FilterChip
              key={c}
              label={c}
              selected={(color ?? product.colors[0]) === c}
              onPress={() => setColor(c)}
            />
          ))}
        </View>
        <Text style={ui.body}>{product.description}</Text>
        <Text style={ui.muted}>
          Retailer: {product.retailer.name} · Mock availability: In stock
        </Text>
        <Button
          title="View at retailer ↗"
          onPress={() => {
            void openRetailer();
          }}
        />
        <Text style={ui.muted}>
          Opens the retailer’s homepage. Sample prices and availability are not
          live.
        </Text>
        <View style={{ gap: 10 }}>
          <Button
            title={active ? "Saved ♥ · Tap to unsave" : "Save this piece"}
            secondary
            onPress={() => toggleSave(id, "product")}
          />
          <Button
            title="Add to board"
            secondary
            onPress={() =>
              router.push({
                pathname: "/add-to-board",
                params: { productId: id },
              })
            }
          />
          <Button
            title="Imagine it in the changing room"
            secondary
            onPress={() =>
              router.push({
                pathname: "/changing-room",
                params: { productId: id },
              })
            }
          />
        </View>
        <SectionHeader
          title="In good company"
          subtitle="A few more pieces you might connect with."
        />
        <ScrollView horizontal contentContainerStyle={{ gap: 14 }}>
          {products
            .filter((p) => p.id !== id)
            .slice(0, 4)
            .map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  );
}
