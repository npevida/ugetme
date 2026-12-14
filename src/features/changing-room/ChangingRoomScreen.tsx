import { useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Button, FilterChip, Screen } from "@/components/common/ui";
import { EditorialImage } from "@/components/common/EditorialImage";
import { useCatalog } from "@/store/catalog";
import { changingRoomService, TryOnResult } from "@/services/changing-room";
import { colors, ui } from "@/constants/design";
export default function ChangingRoomScreen() {
  const { products } = useCatalog();
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const [photo, setPhoto] = useState<string | null>(null);
  const [selected, setSelected] = useState(
    products.find((p) => p.id === productId)?.id ?? products[0].id,
  );
  const [result, setResult] = useState<TryOnResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function select() {
    setError(null);
    try {
      const uri = await changingRoomService.selectPhoto();
      if (uri) {
        setPhoto(uri);
        setResult(null);
      }
    } catch {
      setError(
        "Your photo could not be opened. Check photo access in device settings and try again.",
      );
    }
  }
  async function tryOn() {
    if (!photo) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await changingRoomService.tryOn(photo, selected));
    } catch {
      setError("Could not prepare the prototype. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const product = products.find((p) => p.id === selected)!;
  return (
    <Screen withHeader>
      <Text style={ui.eyebrow}>A LITTLE ROOM FOR POSSIBILITY</Text>
      <Text style={ui.title}>Imagine it on you.</Text>
      <Text style={ui.muted}>
        Prototype only. Choose a full-body photo and a piece to explore the
        flow. Your photo stays on this device during this session.
      </Text>
      <Button
        title={photo ? "Choose a different photo" : "Choose a full-body photo"}
        secondary
        onPress={() => {
          void select();
        }}
      />
      {photo && (
        <EditorialImage
          uri={photo}
          label="Your selected full-body photo"
          style={{ height: 350, borderRadius: 8 }}
        />
      )}
      <Text style={ui.heading}>Choose your piece</Text>
      <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
        {products.map((p) => (
          <FilterChip
            key={p.id}
            label={p.name}
            selected={selected === p.id}
            onPress={() => {
              setSelected(p.id);
              setResult(null);
            }}
          />
        ))}
      </ScrollView>
      <Button
        title="Try it on · Prototype"
        disabled={!photo || busy}
        onPress={() => {
          void tryOn();
        }}
      />
      {busy && <ActivityIndicator color={colors.olive} />}
      {error && (
        <Text
          accessibilityRole="alert"
          style={{ ...ui.body, color: colors.error }}
        >
          {error}
        </Text>
      )}
      {result && (
        <View style={ui.panel}>
          <Text style={ui.eyebrow}>MOCK RESULT · NO AI IMAGE GENERATED</Text>
          <Text style={ui.heading}>Picture the possibilities.</Text>
          <View style={ui.row}>
            <EditorialImage
              uri={result.photoUri}
              label="Your original photo, unchanged"
              style={{ flex: 1, height: 230 }}
            />
            <EditorialImage
              uri={product.images[0].uri}
              label={product.name}
              style={{ flex: 1, height: 230 }}
            />
          </View>
          <Text style={ui.body}>{product.name}</Text>
          <Text style={ui.muted}>
            This is a side-by-side inspiration preview. Real garment rendering
            and fit simulation are not available yet.
          </Text>
        </View>
      )}
    </Screen>
  );
}
