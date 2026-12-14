import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TextInput,
  View,
} from "react-native";
import { Button, EmptyState, FilterChip } from "@/components/common/ui";
import { FilterForm } from "@/components/filters/FilterForm";
import { EditorialImage } from "@/components/common/EditorialImage";
import { colors, ui } from "@/constants/design";
import { searchProducts } from "@/services/catalog";
import { useLibrary } from "@/store/library";
import { useCatalog } from "@/store/catalog";
import type { Product, ProductSearchFilters } from "@/types/models";
import type { InspirationItem } from "../types/board";
import { BoardSheet } from "./BoardSheet";
import { BoardSuggestionCard } from "./BoardSuggestionCard";
export function BoardProductPicker({
  onClose,
  onPick,
  onInspiration,
  initialSource = "Search",
  selectedIds = [],
}: {
  onClose(): void;
  onPick(product: Product): void;
  onInspiration?(item: InspirationItem): void;
  initialSource?: "Search" | "Saved" | "Board items";
  selectedIds?: string[];
}) {
  const { saved, boards } = useLibrary();
  const { boards: editorial } = useCatalog();
  const [source, setSource] = useState(initialSource);
  const [filters, setFilters] = useState<ProductSearchFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      void searchProducts(filters)
        .then((result) => {
          if (active) setProducts(result);
        })
        .catch(() => {
          if (active) setError("The catalog could not be searched. Try again.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters, retry]);
  function changeFilters(value: ProductSearchFilters) {
    setLoading(true);
    setError("");
    setFilters(value);
  }
  const existingIds = useMemo(
    () =>
      new Set(
        [...boards, ...editorial].flatMap((b) =>
          b.items.flatMap((i) => (i.type === "product" ? [i.productId] : [])),
        ),
      ),
    [boards, editorial],
  );
  const visible = products.filter((p) =>
    source === "Saved"
      ? saved.some((s) => s.kind === "product" && s.id === p.id)
      : source === "Board items"
        ? existingIds.has(p.id)
        : true,
  );
  const inspiration =
    source === "Board items" && onInspiration
      ? boards.flatMap((b) =>
          b.items.filter((i): i is InspirationItem => i.type === "inspiration"),
        )
      : [];
  return (
    <BoardSheet title="Find its place." onClose={onClose} scroll={false}>
      <FlatList
        data={loading || error ? [] : visible}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 20,
          gap: 14,
          paddingBottom: 20,
        }}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <Text style={ui.muted}>
              Sample products · editorial reference images · USD
            </Text>
            <View style={ui.wrap}>
              {(["Search", "Saved", "Board items"] as const).map((s) => (
                <FilterChip
                  key={s}
                  label={s}
                  selected={source === s}
                  onPress={() => setSource(s)}
                />
              ))}
            </View>
            <TextInput
              accessibilityLabel="Search products by keyword"
              placeholder="Search products, brands, colors…"
              value={filters.query ?? ""}
              onChangeText={(query) => changeFilters({ ...filters, query })}
              style={ui.input}
            />
            <View style={ui.wrap}>
              <Button
                title={showFilters ? "Hide filters" : "Filter products"}
                secondary
                onPress={() => setShowFilters(!showFilters)}
              />
              <Button
                title="Clear filters"
                secondary
                onPress={() => changeFilters({})}
              />
            </View>
            {showFilters && (
              <FilterForm filters={filters} onChange={changeFilters} />
            )}
            {inspiration.map((i, index) => (
              <View key={`${i.id}-${index}`} style={ui.panel}>
                <EditorialImage
                  uri={i.imageUri}
                  label="Board inspiration"
                  style={{ height: 150 }}
                />
                <Text style={ui.eyebrow}>INSPIRATION · NO PRODUCT LINK</Text>
                <Button
                  title="Use this inspiration"
                  onPress={() => onInspiration?.(i)}
                />
              </View>
            ))}
            {loading && <ActivityIndicator color={colors.olive} />}
            {!!error && (
              <>
                <Text accessibilityRole="alert" style={ui.muted}>
                  {error}
                </Text>
                <Button
                  title="Try again"
                  onPress={() => {
                    setLoading(true);
                    setError("");
                    setRetry(retry + 1);
                  }}
                />
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <EmptyState
              title="Room for a new find"
              message="No products match here. Try Search or clear a filter."
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <BoardSuggestionCard
            product={item}
            added={selectedIds.includes(item.id)}
            onAdd={() => onPick(item)}
          />
        )}
      />
    </BoardSheet>
  );
}
