import { useState } from "react";
import { Text } from "react-native";
import { router } from "expo-router";
import { Screen, Button } from "@/components/common/ui";
import { FilterForm } from "@/components/filters/FilterForm";
import { useLibrary } from "@/store/library";
import { filterProducts } from "@/services/catalog";
import { useCatalog } from "@/store/catalog";
import { colors, ui } from "@/constants/design";
export default function FiltersScreen() {
  const { products } = useCatalog();
  const { filters, setFilters } = useLibrary();
  const [draft, setDraft] = useState(filters);
  const invalid =
    draft.minPrice !== undefined &&
    draft.maxPrice !== undefined &&
    draft.minPrice > draft.maxPrice;
  return (
    <Screen withHeader>
      <Text style={ui.title}>The details make it you.</Text>
      <Text style={ui.muted}>
        Selections within a group match any option. Each group narrows your
        edit.
      </Text>
      <Button
        title="Reset all filters"
        secondary
        onPress={() => setDraft({})}
      />
      <FilterForm filters={draft} onChange={setDraft} />
      {invalid && (
        <Text accessibilityRole="alert" style={{ color: colors.error }}>
          Minimum price must be below maximum price.
        </Text>
      )}
      <Button
        title={`Show ${filterProducts(products, draft).length} pieces`}
        disabled={invalid}
        onPress={() => {
          setFilters(draft);
          router.back();
        }}
      />
    </Screen>
  );
}
