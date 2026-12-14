import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Button, SearchBar } from "@/components/common/ui";
import { colors, ui } from "@/constants/design";
import type { Board, BoardAction } from "../types/board";
import {
  boardAssistantService,
  BoardAssistantResponse,
} from "../services/boardAssistantService";
import {
  BoardSuggestion,
  getBoardCompletionSuggestions,
} from "../services/boardRecommendationService";
import { BoardSheet } from "./BoardSheet";
import { BoardSuggestionCard } from "./BoardSuggestionCard";
const prompts = [
  "add a bag under $150",
  "find me a shoe that works better here",
  "this feels too basic",
  "make this more feminine",
  "add accessories but nothing gold",
  "show me cheaper versions",
  "I hate the dress",
  "make this less dressy",
  "add something red",
];
export function BoardAssistant({
  board,
  initialMode,
  onAction,
  onClose,
}: {
  board: Board;
  initialMode: "ask" | "fill";
  onAction(action: BoardAction): void;
  onClose(): void;
}) {
  const [snapshot] = useState(board);
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState<BoardAssistantResponse | null>(null);
  const [completion, setCompletion] = useState<BoardSuggestion[]>([]);
  const [ignored, setIgnored] = useState<string[]>([]);
  const [busy, setBusy] = useState(initialMode === "fill");
  const [error, setError] = useState("");
  const [styleApplied, setStyleApplied] = useState(false);
  useEffect(() => {
    if (initialMode !== "fill") return;
    let active = true;
    void getBoardCompletionSuggestions(snapshot)
      .then((s) => {
        if (active) setCompletion(s);
      })
      .catch(() => {
        if (active)
          setError(
            "Suggestions could not be loaded. Close this sheet and try again.",
          );
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [snapshot, initialMode]);
  async function ask() {
    if (!message.trim() || busy) return;
    setBusy(true);
    setError("");
    setIgnored([]);
    setCompletion([]);
    setStyleApplied(false);
    try {
      setResponse(await boardAssistantService.respond({ board, message }));
    } catch {
      setError("I couldn’t find those pieces. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const existing = board.items.flatMap((i) =>
    i.type === "product" ? [i.productId] : [],
  );
  return (
    <BoardSheet
      title={
        initialMode === "fill"
          ? "Bring it together."
          : "A little creative company."
      }
      onClose={onClose}
    >
      <Text style={ui.muted}>
        Mock board assistant · suggestions are yours to accept or ignore.
      </Text>
      <SearchBar
        value={message}
        onChangeText={setMessage}
        onSubmit={() => void ask()}
        placeholder="What would make this feel more you?"
      />
      {!response &&
        initialMode === "ask" &&
        prompts.map((p) => (
          <Button
            key={p}
            title={p}
            secondary
            disabled={busy}
            onPress={() => setMessage(p)}
          />
        ))}
      <Button
        title="Find suggestions"
        disabled={busy || !message.trim()}
        onPress={() => void ask()}
      />
      {busy && <ActivityIndicator color={colors.olive} />}
      {!!error && (
        <Text
          accessibilityRole="alert"
          style={{ ...ui.muted, color: colors.error }}
        >
          {error}
        </Text>
      )}
      {!!response && (
        <>
          <Text style={ui.body}>{response.responseText}</Text>
          {response.suggestedProducts
            .filter((p) => !ignored.includes(p.id))
            .map((p) => {
              const replace = response.suggestedActions?.find(
                (a) => a.type === "replace_product" && a.newProductId === p.id,
              );
              const canReplace =
                replace?.type === "replace_product" &&
                existing.includes(replace.oldProductId);
              return (
                <BoardSuggestionCard
                  key={p.id}
                  product={p}
                  added={existing.includes(p.id)}
                  onAdd={() =>
                    onAction({ type: "add_product", productId: p.id })
                  }
                  onReplace={canReplace ? () => onAction(replace) : undefined}
                  onIgnore={() => setIgnored([...ignored, p.id])}
                />
              );
            })}
          {response.suggestedActions
            ?.filter(
              (a) => a.type === "remove_product" || a.type === "update_vibe",
            )
            .map((a, index) =>
              a.type === "remove_product" ? (
                existing.includes(a.productId) && (
                  <Button
                    key={index}
                    title="Remove the piece I disliked"
                    secondary
                    onPress={() => onAction(a)}
                  />
                )
              ) : a.type === "update_vibe" ? (
                <Button
                  key={index}
                  title={
                    styleApplied
                      ? "Style direction updated ✓"
                      : `Use style direction: ${a.vibes.join(", ")}`
                  }
                  secondary
                  disabled={styleApplied}
                  onPress={() => {
                    onAction(a);
                    setStyleApplied(true);
                  }}
                />
              ) : null,
            )}
        </>
      )}
      {completion.map((group) => (
        <View key={group.category} style={{ gap: 12 }}>
          <Text style={ui.heading}>{group.category}</Text>
          <Text style={ui.muted}>{group.reason}</Text>
          {group.products
            .filter((p) => !ignored.includes(p.id))
            .map((p) => (
              <BoardSuggestionCard
                key={p.id}
                product={p}
                added={existing.includes(p.id)}
                onAdd={() => onAction({ type: "add_product", productId: p.id })}
                onIgnore={() => setIgnored([...ignored, p.id])}
              />
            ))}
        </View>
      ))}
      {!busy &&
        !response &&
        !error &&
        initialMode === "fill" &&
        !completion.length && (
          <Text style={ui.body}>
            You have every category covered. Ask for alternatives whenever you
            like.
          </Text>
        )}
    </BoardSheet>
  );
}
