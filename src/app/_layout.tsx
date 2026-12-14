import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { CatalogProvider } from "@/store/catalog";
import { LibraryProvider } from "@/store/library";
import { colors } from "@/constants/design";
export default function RootLayout() {
  return (
    <LibraryProvider>
      <CatalogProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.cream },
            headerTintColor: colors.ink,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.cream },
            headerBackButtonDisplayMode: "minimal",
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="board/[id]"
            options={{ title: "The mood board" }}
          />
          <Stack.Screen
            name="product/[id]"
            options={{ title: "A closer look" }}
          />
          <Stack.Screen
            name="curator/[id]"
            options={{ title: "The curator edit" }}
          />
          <Stack.Screen
            name="filters"
            options={{ presentation: "modal", title: "Make it yours" }}
          />
          <Stack.Screen
            name="create-board"
            options={{ title: "Create a board" }}
          />
          <Stack.Screen
            name="publish-board"
            options={{ title: "Publish your edit" }}
          />
          <Stack.Screen
            name="board-editor"
            options={{ presentation: "modal", title: "Your style space" }}
          />
          <Stack.Screen
            name="add-to-board"
            options={{ presentation: "modal", title: "Add to a board" }}
          />
          <Stack.Screen
            name="changing-room"
            options={{ title: "Changing room" }}
          />
          <Stack.Screen name="settings" options={{ title: "Settings" }} />
        </Stack>
      </CatalogProvider>
    </LibraryProvider>
  );
}
