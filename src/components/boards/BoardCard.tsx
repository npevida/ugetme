import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { BoardCanvas } from "@/features/boards/components/BoardCanvas";
import { Board, Curator } from "@/types/models";
import { useCatalog } from "@/store/catalog";
import { colors, typography, ui } from "@/constants/design";
import { EditorialImage } from "@/components/common/EditorialImage";
import { IconButton } from "@/components/common/ui";
import { useLibrary } from "@/store/library";
export function ImageCollage({
  board,
  height = 330,
}: {
  board: Board;
  height?: number;
}) {
  return (
    <View style={{ minHeight: Math.min(height, 200) }}>
      <BoardCanvas board={board} compact />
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
        {board.coverImage ? (
          <EditorialImage
            uri={board.coverImage}
            label={`${board.title} cover`}
            style={{ height: 330, borderRadius: 8 }}
          />
        ) : (
          <ImageCollage board={board} />
        )}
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
              {board.items.length} pieces ·{" "}
              {board.status === "published" ? "Published locally" : "Private"}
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
