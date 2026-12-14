import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Button, EmptyState, Screen } from "@/components/common/ui";
import { colors, ui } from "@/constants/design";
import { useLibrary } from "@/store/library";
import type { Board } from "./types/board";
import { applyBoardAction, boardImageUris } from "./services/boardService";
import { inspirationService } from "./services/inspirationService";
import { BoardCanvas } from "./components/BoardCanvas";
import { BoardProductPicker } from "./components/BoardProductPicker";
import { BoardSheet } from "./components/BoardSheet";
import { BoardAssistant } from "./components/BoardAssistant";
import { LayoutPicker } from "./components/LayoutPicker";
import { BoardPreview } from "./components/BoardPreview";
import { BoardItemCard } from "./components/BoardItemCard";
import { useCatalog } from "@/store/catalog";
import CreateBoardScreen from "./CreateBoardScreen";
export default function BoardEditorScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { boards, ready } = useLibrary();
  if (!id) return <CreateBoardScreen />;
  if (!ready) return <Screen withHeader />;
  const board = boards.find(
    (b) => b.id === id && b.owned && b.ownerId === "me",
  );
  if (!board)
    return (
      <Screen withHeader>
        <EmptyState
          title="Your own little corner."
          message="Choose one of your boards to edit."
        />
        <Button title="Your boards" onPress={() => router.replace("/boards")} />
      </Screen>
    );
  return <Editor key={board.id} initial={board} />;
}
function Editor({ initial }: { initial: Board }) {
  const { saveBoard } = useLibrary();
  const { products } = useCatalog();
  const [board, setBoard] = useState(initial);
  const [sheet, setSheet] = useState<
    "add" | "search" | "saved" | "ask" | "fill" | "layout" | "preview" | null
  >(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  function edit(change: Partial<Board>) {
    setBoard((b) => ({ ...b, ...change, updatedAt: new Date().toISOString() }));
    setNotice("");
  }
  async function upload() {
    setSheet(null);
    setBusy(true);
    setError("");
    try {
      const images = await inspirationService.pickImages();
      if (images.length)
        setBoard((b) => ({
          ...b,
          items: [...b.items, ...images],
          updatedAt: new Date().toISOString(),
        }));
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Those images could not be imported. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function save(publish = false) {
    setBusy(true);
    setError("");
    try {
      const updated = {
        ...board,
        title: board.title.trim(),
        coverImage:
          board.coverImage &&
          boardImageUris(board, products).includes(board.coverImage)
            ? board.coverImage
            : boardImageUris(board, products)[0],
        status: "draft" as const,
        visibility: "private" as const,
      };
      await saveBoard(updated);
      setBoard(updated);
      setNotice("Saved privately on this device.");
      if (publish)
        router.push({ pathname: "/publish-board", params: { id: board.id } });
    } catch {
      setError("Could not save this board. Please try again before leaving.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen withHeader>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ gap: 18 }}
      >
        <View style={ui.row}>
          <Text style={[ui.eyebrow, { flex: 1 }]}>YOUR STYLE SPACE</Text>
          <Text style={ui.muted}>
            {board.status === "published"
              ? "Published locally"
              : "Private draft"}
          </Text>
        </View>
        <TextInput
          accessibilityLabel="Board title"
          value={board.title}
          onChangeText={(title) => edit({ title })}
          placeholder="Give this feeling a name"
          maxLength={65}
          style={[ui.input, ui.heading, { backgroundColor: "transparent" }]}
        />
        <TextInput
          accessibilityLabel="Optional board description"
          value={board.description}
          onChangeText={(description) => edit({ description })}
          placeholder="A few words about the mood (optional)"
          multiline
          maxLength={600}
          style={ui.input}
        />
        <Text style={ui.muted}>
          {board.items.filter((i) => i.type === "product").length} products ·{" "}
          {board.items.filter((i) => i.type === "inspiration").length}{" "}
          inspiration images
        </Text>
        <BoardCanvas board={board} />
        <View style={ui.wrap}>
          <Button
            title="＋ Add"
            disabled={busy}
            onPress={() => setSheet("add")}
          />
          <Button
            title="Ask AI ✧"
            secondary
            disabled={busy}
            onPress={() => setSheet("ask")}
          />
          <Button
            title="Auto Arrange"
            secondary
            onPress={() => setSheet("layout")}
          />
          <Button
            title="Preview"
            secondary
            onPress={() => setSheet("preview")}
          />
        </View>
        <View style={{ ...ui.panel, backgroundColor: colors.sage }}>
          <Text style={ui.heading}>A little more possibility.</Text>
          <Text style={ui.muted}>
            Find the finishing pieces. Choose what belongs, leave the rest.
          </Text>
          <Button
            title="✧ Fill This Board"
            disabled={busy}
            onPress={() => setSheet("fill")}
          />
        </View>
        {!!board.vibes.length && (
          <Text style={ui.muted}>{board.vibes.join(" · ")}</Text>
        )}
        <Text style={ui.heading}>In your edit</Text>
        {board.items.map((item) => (
          <BoardItemCard
            key={item.id}
            item={item}
            onRemove={() =>
              edit({
                items: board.items.filter((i) => i.id !== item.id),
                coverImage: undefined,
              })
            }
          />
        ))}
        <Text style={ui.muted}>
          Sample catalog · editorial reference imagery. Your edits stay here
          until you save. Inspiration images are never treated as products.
        </Text>
        <Button
          title="Save privately"
          disabled={busy || !board.title.trim()}
          onPress={() => void save()}
        />
        <Button
          title="Publish board ↗"
          secondary
          disabled={busy || !board.title.trim()}
          onPress={() => void save(true)}
        />
        {busy && <ActivityIndicator color={colors.olive} />}
        {!!notice && (
          <Text accessibilityLiveRegion="polite" style={ui.muted}>
            {notice}
          </Text>
        )}
        {!!error && (
          <Text
            accessibilityRole="alert"
            style={{ ...ui.muted, color: colors.error }}
          >
            {error}
          </Text>
        )}
      </KeyboardAvoidingView>
      {sheet === "add" && (
        <BoardSheet
          title="Add a little something."
          onClose={() => setSheet(null)}
        >
          <Button title="Search Products" onPress={() => setSheet("search")} />
          <Button title="Ask AI" secondary onPress={() => setSheet("ask")} />
          <Button title="Saved" secondary onPress={() => setSheet("saved")} />
          <Button
            title="Upload Inspiration"
            secondary
            onPress={() => void upload()}
          />
        </BoardSheet>
      )}
      {(sheet === "search" || sheet === "saved") && (
        <BoardProductPicker
          initialSource={sheet === "saved" ? "Saved" : "Search"}
          selectedIds={board.items.flatMap((i) =>
            i.type === "product" ? [i.productId] : [],
          )}
          onClose={() => setSheet(null)}
          onPick={(p) => {
            setBoard((b) =>
              applyBoardAction(b, { type: "add_product", productId: p.id }),
            );
            setNotice("");
          }}
        />
      )}
      {(sheet === "ask" || sheet === "fill") && (
        <BoardAssistant
          board={board}
          initialMode={sheet}
          onClose={() => setSheet(null)}
          onAction={(action) => {
            setBoard((b) => applyBoardAction(b, action));
            setNotice("");
          }}
        />
      )}
      {sheet === "layout" && (
        <BoardSheet
          title="Let it fall into place."
          onClose={() => setSheet(null)}
        >
          <Text style={ui.muted}>
            Five ways to tell your story. No dragging or resizing needed.
          </Text>
          <LayoutPicker
            value={board.layoutStyle}
            onChange={(layoutStyle) => edit({ layoutStyle })}
          />
          <BoardCanvas board={board} compact />
          <Button title="Use this layout" onPress={() => setSheet(null)} />
        </BoardSheet>
      )}
      {sheet === "preview" && (
        <BoardSheet title="Your public preview" onClose={() => setSheet(null)}>
          <BoardPreview board={board} />
        </BoardSheet>
      )}
    </Screen>
  );
}
