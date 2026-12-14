import { useState } from "react";
import { Image, StyleProp, Text, View, ViewStyle } from "react-native";
import { colors, ui } from "@/constants/design";
export function EditorialImage({
  uri,
  label,
  style,
}: {
  uri: string;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <View
      style={[{ overflow: "hidden", backgroundColor: colors.paper }, style]}
    >
      {failed ? (
        <View style={{ flex: 1, justifyContent: "center", padding: 12 }}>
          <Text style={ui.muted}>{label}</Text>
          <Text style={ui.muted}>Image unavailable</Text>
        </View>
      ) : (
        <Image
          source={{ uri }}
          accessibilityLabel={label}
          onError={() => setFailed(true)}
          resizeMode="cover"
          style={{ width: "100%", height: "100%" }}
        />
      )}
    </View>
  );
}
