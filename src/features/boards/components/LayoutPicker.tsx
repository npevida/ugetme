import { View } from "react-native";
import { FilterChip } from "@/components/common/ui";
import { layoutStyles } from "../services/boardService";
import type { BoardLayoutStyle } from "../types/board";
export function LayoutPicker({
  value,
  onChange,
}: {
  value: BoardLayoutStyle;
  onChange(value: BoardLayoutStyle): void;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {layoutStyles.map((l) => (
        <FilterChip
          key={l.value}
          label={l.label}
          selected={l.value === value}
          onPress={() => onChange(l.value)}
        />
      ))}
    </View>
  );
}
