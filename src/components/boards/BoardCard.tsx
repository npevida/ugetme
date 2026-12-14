import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Board, Curator } from "@/types/models";
import { useCatalog } from "@/store/catalog";
import { colors, typography, ui } from "@/constants/design";
import { EditorialImage } from "@/components/common/EditorialImage";
import { IconButton, EmptyState } from "@/components/common/ui";
import { useLibrary } from "@/store/library";
export function ImageCollage({
  board,
  height = 330,
}: {
  board: Board;
  height?: number;
}) {
  const { products } = useCatalog();
  const photos = board.items
    .map((i) => products.find((p) => p.id === i.productId))
    .filter((p) => p !== undefined)
    .slice(0, 3);
  if (!photos.length)
    return (
      <EmptyState
        title="A fresh canvas"
        message="Add pieces that feel like you."
      />
    );
  return (
    <View
      style={{
        height,
        flexDirection: "row",
        gap: 5,
        backgroundColor: colors.paper,
        padding: 5,
        borderRadius: 6,
        overflow: "hidden",
      }}
    >
      <EditorialImage
        uri={photos[0].images[0].uri}
        label={photos[0].name}
        style={{ flex: 1.2 }}
      />
      <View style={{ flex: 1, gap: 5 }}>
        {photos.slice(1).map((p) => (
          <EditorialImage
            key={p.id}
            uri={p.images[0].uri}
            label={p.name}
            style={{ flex: 1 }}
          />
        ))}
        {photos.length === 1 && (
          <View style={{ flex: 1, padding: 16, justifyContent: "center" }}>
            <Text style={{ ...ui.heading, fontStyle: "italic" }}>
              a little more you.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
export function BoardCard({ board }: { board: Board }) {
  const { saved, toggleSave } = useLibrary();
  const { curators } = useCatalog();
  const curator = curators.find((c) => c.id === board.curatorId);
  const active = saved.some((s) => s.id === board.id && s.kind === "board");
  return (
    <View style={{ gap: 10 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open board ${board.title}`}
        onPress={() =>
          router.push({ pathname: "/board/[id]", params: { id: board.id } })
        }
      >
        <ImageCollage board={board} />
      </Pressable>
      <View style={{ ...ui.row, justifyContent: "space-between" }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text
            style={{
              fontFamily: typography.display,
              fontSize: 26,
              color: colors.ink,
            }}
          >
            {board.title}
          </Text>
          {curator ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`View curator ${curator.name}`}
              onPress={() =>
                router.push({
                  pathname: "/curator/[id]",
                  params: { id: curator.id },
                })
              }
            >
              <Text style={ui.muted}>
                Curated by {curator.name} · {board.items.length} pieces
              </Text>
            </Pressable>
          ) : (
            <Text style={ui.muted}>
              {board.items.length} pieces · Just for you
            </Text>
          )}
        </View>
        <IconButton
          name="heart"
          label={`${active ? "Unsave" : "Save"} board ${board.title}`}
          active={active}
          onPress={() => toggleSave(board.id, "board")}
        />
      </View>
    </View>
  );
}
export function CuratorCard({ curator }: { curator: Curator }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Explore ${curator.name}`}
      onPress={() =>
        router.push({ pathname: "/curator/[id]", params: { id: curator.id } })
      }
      style={{ ...ui.row, ...ui.panel }}
    >
      <EditorialImage
        uri={curator.avatar}
        label={curator.name}
        style={{ width: 56, height: 56, borderRadius: 28 }}
      />
      <View style={{ flex: 1 }}>
        <Text style={ui.heading}>{curator.name}</Text>
        <Text style={ui.muted}>
          {curator.handle} · Independent perspectives
        </Text>
      </View>
    </Pressable>
  );
}
