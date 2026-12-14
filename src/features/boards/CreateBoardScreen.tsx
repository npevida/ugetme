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
import { Button, FilterChip, Screen } from "@/components/common/ui";
import { colors, ui } from "@/constants/design";
import { useLibrary } from "@/store/library";
import { useCatalog } from "@/store/catalog";
import type { Product } from "@/types/models";
import type { BoardItem, VibeInterpretation } from "./types/board";
import { boardService, newId, productItem } from "./services/boardService";
import { boardAssistantService } from "./services/boardAssistantService";
import { inspirationService } from "./services/inspirationService";
import { BoardProductPicker } from "./components/BoardProductPicker";
import { BoardSuggestionCard } from "./components/BoardSuggestionCard";
import { EditorialImage } from "@/components/common/EditorialImage";
const examples = [
  "Ibiza dinner outfits but understated",
  "Model off duty in Copenhagen but more feminine",
  "Summer in the South of France",
  "Cool-girl office outfits in neutrals",
  "Miami dinner but not too dressy",
];
const methods = [
  "Describe the vibe",
  "Start from an item",
  "Start from inspiration",
  "Blank board",
] as const;
export default function CreateBoardScreen() {
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const { products } = useCatalog();
  const anchorProduct = products.find((p) => p.id === productId);
  const { saveBoard, ready } = useLibrary();
  const [method, setMethod] = useState<(typeof methods)[number]>(
    anchorProduct ? "Start from an item" : "Describe the vibe",
  );
  const [prompt, setPrompt] = useState("");
  const [interpretation, setInterpretation] =
    useState<VibeInterpretation | null>(null);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [anchors, setAnchors] = useState<BoardItem[]>([]);
  const [title, setTitle] = useState("");
  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [interpreted, setInterpreted] = useState(false);
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Something went wrong. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function interpret() {
    await run(async () => {
      const result = await boardAssistantService.interpretVibe(prompt);
      setInterpretation(result);
      setTitle(result.titleSuggestion);
      setSuggestions(await boardAssistantService.suggestForVibe(result));
      setSelected([]);
      setInterpreted(true);
    });
  }
  async function chooseAnchor(product: Product) {
    setPicker(false);
    await run(async () => {
      setAnchors([productItem(product.id)]);
      setTitle(`${product.name}, reimagined`.slice(0, 65));
      const result = await boardAssistantService.interpretVibe(
        `Style around ${product.name}`,
      );
      result.vibes = product.attributes.vibe;
      result.colors = product.colors;
      result.categories = [
        "Dresses",
        "Tops",
        "Shoes",
        "Bags",
        "Jewelry",
        "Outerwear",
      ].filter((c) => !product.attributes.category.includes(c));
      setInterpretation(result);
      setSuggestions(
        (await boardAssistantService.suggestForVibe(result)).filter(
          (p) => p.id !== product.id,
        ),
      );
      setSelected([]);
      setInterpreted(true);
    });
  }
  async function chooseInspiration(existing?: BoardItem[]) {
    setPicker(false);
    await run(async () => {
      const images = existing ?? (await inspirationService.pickImages());
      if (!images.length) return;
      setAnchors(images);
      setTitle("A feeling to follow");
      const metadata = await boardAssistantService.interpretInspiration(
        images.flatMap((i) => (i.type === "inspiration" ? [i.imageUri] : [])),
      );
      const result: VibeInterpretation = {
        originalPrompt: "",
        titleSuggestion: "A feeling to follow",
        occasions: ["Vacation"],
        vibes: metadata.vibes,
        colors: metadata.colors,
        categories: metadata.suggestedCategories,
        pricePreference: null,
      };
      setInterpretation(result);
      setSuggestions(await boardAssistantService.suggestForVibe(result));
      setSelected([]);
      setInterpreted(true);
    });
  }
  async function create() {
    await run(async () => {
      const board = boardService.create({
        title: title.trim() || "Untitled mood",
        vibes: interpretation?.vibes ?? [],
        items: [
          ...anchors,
          ...selected
            .filter(
              (id) =>
                !anchors.some(
                  (i) => i.type === "product" && i.productId === id,
                ),
            )
            .map(productItem),
        ],
      });
      await saveBoard(board);
      router.replace({ pathname: "/board-editor", params: { id: board.id } });
    });
  }
  return (
    <Screen withHeader>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ gap: 20 }}
      >
        <Text style={ui.eyebrow}>A THOUGHT. A FEELING. A NEW OBSESSION.</Text>
        <Text style={ui.title}>Every mood starts somewhere.</Text>
        <Text style={ui.muted}>
          Bring the feeling. We’ll help you find the pieces.
        </Text>
        <View style={ui.wrap}>
          {methods.map((m) => (
            <FilterChip
              key={m}
              label={m}
              selected={method === m}
              onPress={() => {
                if (busy) return;
                setMethod(m);
                setInterpreted(false);
                setInterpretation(null);
                setSuggestions([]);
                setSelected([]);
                setAnchors([]);
                setTitle("");
                setError("");
              }}
            />
          ))}
        </View>
        {method === "Describe the vibe" && (
          <>
            <Text style={ui.heading}>What are you imagining?</Text>
            <TextInput
              accessibilityLabel="Describe your board’s vibe"
              multiline
              placeholder="Summer in Italy but not overly feminine…"
              style={[ui.input, { minHeight: 140, textAlignVertical: "top" }]}
              value={prompt}
              onChangeText={(text) => {
                setPrompt(text);
                setInterpreted(false);
              }}
              maxLength={600}
            />
            {!interpreted && (
              <>
                <Button
                  title="Find my mood ✧"
                  disabled={!prompt.trim() || busy}
                  onPress={() => void interpret()}
                />
                <Text style={ui.eyebrow}>A LITTLE INSPIRATION</Text>
                {examples.map((example) => (
                  <FilterChip
                    key={example}
                    label={example}
                    onPress={() => {
                      setPrompt(example);
                      setInterpreted(false);
                    }}
                  />
                ))}
              </>
            )}
          </>
        )}
        {method === "Start from an item" && (
          <>
            <Text style={ui.heading}>One piece. A whole new possibility.</Text>
            <Text style={ui.muted}>
              Choose from Saved, product search, or an existing board.
            </Text>
            {anchorProduct && !interpreted && (
              <Button
                title={`Start with ${anchorProduct.name}`}
                disabled={busy}
                onPress={() => void chooseAnchor(anchorProduct)}
              />
            )}
            <Button
              title="Choose an anchor item"
              secondary
              disabled={busy}
              onPress={() => setPicker(true)}
            />
          </>
        )}
        {method === "Start from inspiration" && (
          <>
            <Text style={ui.heading}>Follow a feeling.</Text>
            <Text style={ui.muted}>
              Outfit photos, screenshots, interiors, a place you love. Add up to
              8 images at a time.
            </Text>
            <Button
              title="Upload inspiration"
              disabled={busy}
              onPress={() => void chooseInspiration()}
            />
            <Text style={ui.muted}>
              Images stay on this device. Style suggestions use a sample
              interpretation; no image analysis takes place.
            </Text>
          </>
        )}
        {method === "Blank board" && (
          <>
            <Text style={ui.heading}>A little space, just for you.</Text>
            <Text style={ui.muted}>
              Add pieces whenever inspiration finds you. Automatic layouts will
              do the arranging.
            </Text>
          </>
        )}
        {anchors.map((item) => (
          <View key={item.id} style={ui.panel}>
            {item.type === "inspiration" ? (
              <>
                <EditorialImage
                  uri={item.imageUri}
                  label="Your inspiration"
                  style={{ height: 180 }}
                />
                <Text style={ui.eyebrow}>INSPIRATION</Text>
              </>
            ) : (
              <View style={{ gap: 5 }}>
                <Text style={ui.body}>
                  Anchor · {products.find((p) => p.id === item.productId)?.name}
                </Text>
                <Text style={ui.muted}>
                  {products.find((p) => p.id === item.productId)?.brand.name} ·
                  ${products.find((p) => p.id === item.productId)?.price} ·
                  Sample piece
                </Text>
              </View>
            )}
          </View>
        ))}
        {(interpreted || method === "Blank board") && (
          <>
            <TextInput
              accessibilityLabel="Suggested board title"
              placeholder="Board title"
              value={title}
              onChangeText={setTitle}
              style={ui.input}
              maxLength={65}
            />
            {!!interpretation && (
              <Text style={ui.muted}>
                {interpretation.vibes.join(" · ")} ·{" "}
                {interpretation.colors.join(", ")}
              </Text>
            )}
            {!!suggestions.length && (
              <>
                <Text style={ui.heading}>A few pieces to start.</Text>
                <Text style={ui.muted}>
                  Mock suggestions · choose any you love, or begin with just
                  your inspiration.
                </Text>
              </>
            )}
            {suggestions.map((p) => (
              <View key={p.id}>
                <BoardSuggestionCard
                  product={p}
                  added={selected.includes(p.id)}
                  onAdd={() => setSelected([...selected, p.id])}
                  onIgnore={() => {
                    setSelected(selected.filter((id) => id !== p.id));
                    setSuggestions(suggestions.filter((s) => s.id !== p.id));
                  }}
                />
              </View>
            ))}
            <Button
              title={`Create board${selected.length ? ` · ${selected.length} selected` : ""}`}
              disabled={
                busy || !ready || (method !== "Blank board" && !title.trim())
              }
              onPress={() => void create()}
            />
          </>
        )}
        {busy && <ActivityIndicator color={colors.olive} />}
        {!!error && (
          <Text
            accessibilityRole="alert"
            style={{ ...ui.muted, color: colors.error }}
          >
            {error}
          </Text>
        )}
      </KeyboardAvoidingView>
      {picker && (
        <BoardProductPicker
          onClose={() => setPicker(false)}
          onPick={(p) => void chooseAnchor(p)}
          onInspiration={(i) => void chooseInspiration([{ ...i, id: newId() }])}
        />
      )}
    </Screen>
  );
}
