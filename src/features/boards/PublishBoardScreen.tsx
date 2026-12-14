import { useState } from "react";
import { Pressable, Switch, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Button, EmptyState, Screen } from "@/components/common/ui";
import { EditorialImage } from "@/components/common/EditorialImage";
import { useLibrary } from "@/store/library";
import { useCatalog } from "@/store/catalog";
import { colors, ui } from "@/constants/design";
import type { Board } from "./types/board";
import {
  boardImageUris,
  publishErrors,
  validRetailerUrl,
} from "./services/boardService";
import { BoardPreview } from "./components/BoardPreview";
import { BoardSheet } from "./components/BoardSheet";
export default function PublishBoardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { boards, ready } = useLibrary();
  if (!ready) return <Screen withHeader />;
  const board = boards.find(
    (b) => b.id === id && b.owned && b.ownerId === "me",
  );
  if (!board)
    return (
      <Screen withHeader>
        <EmptyState
          title="Board not found"
          message="Open one of your boards to publish it."
        />
      </Screen>
    );
  return <PublishForm key={board.id} initial={board} />;
}
function PublishForm({ initial }: { initial: Board }) {
  const { products } = useCatalog();
  const { saveBoard } = useLibrary();
  const [board, setBoard] = useState({
    ...initial,
    visibility: "public" as const,
  });
  const [tags, setTags] = useState(initial.vibes.join(", "));
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [saveError, setSaveError] = useState("");
  const uris = [...new Set(boardImageUris(board, products))];
  const productItems = board.items.filter((i) => i.type === "product");
  const missingLinks = productItems.filter((i) => {
    const p = products.find((p) => p.id === i.productId);
    return (
      !p || !validRetailerUrl(p.affiliateUrl ?? p.productUrl ?? p.retailer.url)
    );
  });
  const value = {
    ...board,
    vibes: [
      ...new Set(
        tags
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
      ),
    ],
  };
  async function publish() {
    const problems = publishErrors(value, products);
    setErrors(problems);
    setSaveError("");
    if (problems.length) return;
    setBusy(true);
    try {
      await saveBoard({
        ...value,
        title: value.title.trim(),
        description: value.description.trim(),
        status: "published",
      });
      router.dismissTo({ pathname: "/board/[id]", params: { id: value.id } });
    } catch {
      setSaveError(
        "Publishing could not be saved on this device. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen withHeader>
      <Text style={ui.eyebrow}>YOUR POINT OF VIEW, SHARED</Text>
      <Text style={ui.title}>An edit worth sharing.</Text>
      <Text style={ui.muted}>
        Publishing makes this board public in this device’s sample feed. Nothing
        is uploaded or shared online.
      </Text>
      <Text style={ui.body}>Board title</Text>
      <TextInput
        accessibilityLabel="Publish board title"
        style={ui.input}
        value={board.title}
        onChangeText={(title) => setBoard({ ...board, title })}
        maxLength={65}
      />
      <Text style={ui.body}>Description</Text>
      <TextInput
        accessibilityLabel="Publish board description"
        placeholder="Tell the story behind this edit…"
        multiline
        style={[ui.input, { minHeight: 100, textAlignVertical: "top" }]}
        value={board.description}
        onChangeText={(description) => setBoard({ ...board, description })}
        maxLength={600}
      />
      <Text style={ui.body}>Tags / vibes</Text>
      <TextInput
        accessibilityLabel="Board tags separated by commas"
        placeholder="Summer, minimal, Mediterranean"
        style={ui.input}
        value={tags}
        onChangeText={setTags}
        maxLength={300}
      />
      <Text style={ui.heading}>Choose a cover</Text>
      <Text style={ui.muted}>Tap an image from your board.</Text>
      <View style={ui.wrap}>
        {uris.map((uri, index) => (
          <Pressable
            key={uri}
            accessibilityRole="button"
            accessibilityLabel={`Choose cover ${index + 1}`}
            accessibilityState={{ selected: board.coverImage === uri }}
            onPress={() => setBoard({ ...board, coverImage: uri })}
            style={{
              width: "30%",
              borderWidth: 3,
              borderColor:
                board.coverImage === uri ? colors.olive : "transparent",
              borderRadius: 8,
              overflow: "hidden",
            }}
          >
            <EditorialImage
              uri={uri}
              label={`Cover option ${index + 1}`}
              style={{ height: 115 }}
            />
            {board.coverImage === uri && (
              <Text style={{ ...ui.muted, textAlign: "center" }}>
                Selected ✓
              </Text>
            )}
          </Pressable>
        ))}
      </View>
      {!uris.length && (
        <Text style={ui.muted}>
          Add a product or inspiration image in the editor to choose a cover.
        </Text>
      )}
      <View style={ui.panel}>
        <Text style={ui.body}>
          Products linked: {productItems.length - missingLinks.length}
        </Text>
        <Text style={ui.body}>
          Inspiration images:{" "}
          {board.items.filter((i) => i.type === "inspiration").length}
        </Text>
        <Text style={ui.muted}>
          Sample products use brand homepages, not verified purchase listings.
        </Text>
        {!!missingLinks.length && (
          <Text
            accessibilityRole="alert"
            style={{ ...ui.muted, color: colors.error }}
          >
            Warning: {missingLinks.length} products have missing or invalid
            retailer URLs.
          </Text>
        )}
      </View>
      {(
        [
          ["showOnProfile", "Show on my profile"],
          ["allowRemix", "Allow remix"],
        ] as const
      ).map(([key, label]) => (
        <View key={key} style={{ ...ui.row, justifyContent: "space-between" }}>
          <Text style={ui.body}>{label}</Text>
          <Switch
            accessibilityLabel={label}
            value={board[key]}
            onValueChange={(v) => setBoard({ ...board, [key]: v })}
            trackColor={{ true: colors.olive }}
          />
        </View>
      ))}
      <Text style={ui.muted}>
        Remix permission is saved for a future feature.
      </Text>
      <Text style={ui.eyebrow}>VISIBILITY · PUBLIC</Text>
      <Button title="Preview" secondary onPress={() => setPreview(true)} />
      {errors.map((e) => (
        <Text
          key={e}
          accessibilityRole="alert"
          style={{ ...ui.muted, color: colors.error }}
        >
          {e}
        </Text>
      ))}
      {!!saveError && (
        <Text
          accessibilityRole="alert"
          style={{ ...ui.muted, color: colors.error }}
        >
          {saveError}
        </Text>
      )}
      <Button
        title={busy ? "Publishing…" : "Publish board"}
        disabled={busy}
        onPress={() => void publish()}
      />
      {preview && (
        <BoardSheet
          title="Your public preview"
          onClose={() => setPreview(false)}
        >
          <BoardPreview board={value} />
        </BoardSheet>
      )}
    </Screen>
  );
}
