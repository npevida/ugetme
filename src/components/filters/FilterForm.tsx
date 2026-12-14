import { Text, TextInput, View } from "react-native";
import { FilterChip } from "@/components/common/ui";
import { ui } from "@/constants/design";
import { ProductSearchFilters } from "@/types/models";
import { useCatalog } from "@/store/catalog";
type MultiKey = Exclude<
  keyof ProductSearchFilters,
  "minPrice" | "maxPrice" | "sort" | "query"
>;
const groups: { key: MultiKey; title: string; values: string[] }[] = [
  {
    key: "category",
    title: "Category",
    values: [
      "Tops",
      "Bottoms",
      "Pants",
      "Skirts",
      "Dresses",
      "Shoes",
      "Bags",
      "Jewelry",
      "Outerwear",
      "Knitwear",
    ],
  },
  { key: "size", title: "Size", values: ["XS", "S", "M", "L", "XL"] },
  {
    key: "color",
    title: "Color",
    values: [
      "Black",
      "White",
      "Cream",
      "Brown",
      "Olive",
      "Tan",
      "Red",
      "Gold",
      "Silver",
    ],
  },
  {
    key: "brand",
    title: "Brand",
    values: [],
  },
  {
    key: "retailer",
    title: "Retailer",
    values: [],
  },
  {
    key: "occasion",
    title: "Occasion",
    values: ["Everyday", "Vacation", "Work", "Going Out", "Events"],
  },
  {
    key: "vibe",
    title: "Style / vibe",
    values: [
      "Relaxed tailoring",
      "Warm neutrals",
      "Feminine details",
      "Minimal basics",
    ],
  },
  { key: "fit", title: "Fit", values: ["Relaxed", "Fitted", "Oversized"] },
  { key: "length", title: "Length", values: ["Regular", "Midi"] },
  { key: "neckline", title: "Neckline", values: ["Scoop", "V-neck"] },
  {
    key: "sleeveLength",
    title: "Sleeve length",
    values: ["Sleeveless", "Long"],
  },
  {
    key: "material",
    title: "Material",
    values: ["Cotton", "Linen", "Silk", "Wool"],
  },
  { key: "availability", title: "Availability", values: ["In stock"] },
];
export function FilterForm({
  filters,
  onChange,
}: {
  filters: ProductSearchFilters;
  onChange: (value: ProductSearchFilters) => void;
}) {
  const { products } = useCatalog();
  const availableGroups = groups.map((g) =>
    g.key === "brand"
      ? { ...g, values: [...new Set(products.map((p) => p.brand.name))] }
      : g.key === "retailer"
        ? { ...g, values: [...new Set(products.map((p) => p.retailer.name))] }
        : g,
  );
  return (
    <View style={{ gap: 24 }}>
      <Text style={ui.heading}>Price range · USD</Text>
      <View style={ui.row}>
        {(["minPrice", "maxPrice"] as const).map((key) => (
          <TextInput
            key={key}
            accessibilityLabel={
              key === "minPrice"
                ? "Minimum price in dollars"
                : "Maximum price in dollars"
            }
            placeholder={key === "minPrice" ? "Min $" : "Max $"}
            keyboardType="numeric"
            value={filters[key]?.toString() ?? ""}
            style={[ui.input, { flex: 1 }]}
            onChangeText={(text) => {
              const n = text.replace(/[^0-9]/g, "");
              onChange({ ...filters, [key]: n ? Number(n) : undefined });
            }}
          />
        ))}
      </View>
      {availableGroups.map((g) => (
        <View key={g.key} style={{ gap: 12 }}>
          <Text style={ui.heading}>{g.title}</Text>
          <View style={ui.wrap}>
            {g.values.map((v) => (
              <FilterChip
                key={v}
                label={v}
                selected={filters[g.key]?.includes(v)}
                onPress={() => {
                  const current = filters[g.key] ?? [];
                  onChange({
                    ...filters,
                    [g.key]: current.includes(v)
                      ? current.filter((i) => i !== v)
                      : [...current, v],
                  });
                }}
              />
            ))}
          </View>
        </View>
      ))}
      <Text style={ui.heading}>Sort by</Text>
      <View style={ui.wrap}>
        {(
          [
            { key: "recommended", label: "Recommended" },
            { key: "price-low", label: "Price: low to high" },
            { key: "price-high", label: "Price: high to low" },
          ] as const
        ).map((s) => (
          <FilterChip
            key={s.key}
            label={s.label}
            selected={(filters.sort ?? "recommended") === s.key}
            onPress={() => onChange({ ...filters, sort: s.key })}
          />
        ))}
      </View>
    </View>
  );
}
