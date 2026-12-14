import { useRef } from "react";
import { ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Button, EmptyState, SectionHeader } from "@/components/common/ui";
import { SafeAreaView } from "react-native-safe-area-context";
import { EditorialImage } from "@/components/common/EditorialImage";
import { BoardCanvas } from "@/features/boards/components/BoardCanvas";
import { ProductGrid } from "@/components/products/ProductCard";
import { useCatalog } from "@/store/catalog";
import { useLibrary } from "@/store/library";
import { ui } from "@/constants/design";
export default function BoardDetail() {
  const { curators, boards: editorialBoards, products } = useCatalog();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    boards,
    saved,
    toggleSave,
    following,
    toggleFollow,
    toggleBoardProduct,
  } = useLibrary();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const shopPosition = useRef(0);
  const board = [...editorialBoards, ...boards].find((b) => b.id === id);
  if (!board)
    return (
      <SafeAreaView style={ui.page}>
        <EmptyState
          title="Board not found"
          message="Return to your style space to choose another board."
        />
        <Button title="Your boards" onPress={() => router.replace("/boards")} />
      </SafeAreaView>
    );
  const curator = curators.find((c) => c.id === board.curatorId);
  const items = products.filter((p) =>
    board.items.some((i) => i.type === "product" && i.productId === p.id),
  );
  const active = saved.some((s) => s.id === id && s.kind === "board");
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView ref={scroll} contentContainerStyle={ui.content}>
        <Text style={ui.eyebrow}>
          {board.category.toUpperCase()} / THE EDIT
        </Text>
        <Text style={ui.title}>{board.title}</Text>
        {curator && (
          <Button
            title={`Curated by ${curator.name} ↗`}
            secondary
            onPress={() =>
              router.push({
                pathname: "/curator/[id]",
                params: { id: curator.id },
              })
            }
          />
        )}
        {!!board.coverImage && (
          <EditorialImage
            uri={board.coverImage}
            label={`${board.title} cover`}
            style={{ height: 230, borderRadius: 8 }}
          />
        )}
        <BoardCanvas board={board} interactive />
        <Text style={ui.body}>{board.description}</Text>
        <Text style={ui.muted}>
          {board.status === "published" ? "Published locally" : "Private draft"}{" "}
          · {board.vibes.join(" · ")}
        </Text>
        <View style={{ gap: 10 }}>
          <Button
            title={active ? "Saved to your collection ♥" : "Save this board"}
            onPress={() => toggleSave(id, "board")}
          />
          {curator && (
            <Button
              title={
                following.includes(curator.id)
                  ? "Following · Unfollow"
                  : `Follow ${curator.name}`
              }
              secondary
              onPress={() => toggleFollow(curator.id)}
            />
          )}
          {board.owned && (
            <Button
              title="Edit board"
              secondary
              onPress={() =>
                router.push({ pathname: "/board-editor", params: { id } })
              }
            />
          )}
          <Button
            title="Shop this board ↓"
            secondary
            onPress={() =>
              scroll.current?.scrollTo({
                y: shopPosition.current,
                animated: true,
              })
            }
          />
        </View>
        <View
          onLayout={(e) => {
            shopPosition.current = e.nativeEvent.layout.y;
          }}
        >
          <SectionHeader
            title="The pieces behind the mood"
            subtitle={`${items.length} shoppable pieces · Sample catalog`}
          />
        </View>
        {items.length ? (
          <ProductGrid products={items} />
        ) : (
          <EmptyState
            title="Your next obsession goes here"
            message="Open any product and choose Add to board."
          />
        )}
        {board.owned && items.length > 0 && (
          <View style={ui.panel}>
            <Text style={ui.heading}>Edit your collection</Text>
            {items.map((p) => (
              <Button
                key={p.id}
                title={`Remove ${p.name}`}
                secondary
                onPress={() => toggleBoardProduct(id, p.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
