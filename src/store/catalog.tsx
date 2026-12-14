import { createContext, PropsWithChildren, useContext } from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCatalogLoader } from "@/hooks/use-catalog";
import { Button, EmptyState } from "@/components/common/ui";
import { colors, ui } from "@/constants/design";
const CatalogContext = createContext<ReturnType<
  typeof useCatalogLoader
> | null>(null);
export function CatalogProvider({ children }: PropsWithChildren) {
  const catalog = useCatalogLoader();
  return (
    <CatalogContext.Provider value={catalog}>
      {catalog.loading ? (
        <SafeAreaView style={[ui.page, { justifyContent: "center" }]}>
          <ActivityIndicator
            color={colors.olive}
            accessibilityLabel="Loading the editorial catalog"
          />
        </SafeAreaView>
      ) : catalog.error ? (
        <SafeAreaView style={ui.page}>
          <View style={ui.content}>
            <EmptyState title="A moment, please" message={catalog.error} />
            <Button title="Try again" onPress={catalog.retry} />
          </View>
        </SafeAreaView>
      ) : (
        children
      )}
    </CatalogContext.Provider>
  );
}
export function useCatalog() {
  const value = useContext(CatalogContext);
  if (!value) throw new Error("CatalogProvider required");
  return value;
}
