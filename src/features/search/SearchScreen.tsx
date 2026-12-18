import { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import {
  Screen,
  Button,
  FilterChip,
  IconButton,
  SearchBar,
} from "@/components/common/ui";
import { SearchResults } from "@/components/search/SearchResults";
import { ui, colors } from "@/constants/design";
import { useLibrary } from "@/store/library";
import { filterProducts, searchProducts } from "@/services/catalog";
import { useCatalog } from "@/store/catalog";
import type { SearchConversationContext } from "@/types/search-intent";
import { SearchMessage } from "@/types/models";
const examples = [
  "Rooftop dinner in Miami, cool-girl, under $150",
  "A black top for jeans and a bar",
  "Linen pieces for a beach vacation",
];
export default function SearchScreen() {
  const { products } = useCatalog();
  const [query, setQuery] = useState("");
  const [context, setContext] = useState<SearchConversationContext>({});
  const [interpretationSource, setInterpretationSource] = useState<
    "server" | "local" | null
  >(null);
  const [messages, setMessages] = useState<SearchMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextMessage = useRef(0);
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { filters, setFilters } = useLibrary();
  const currentResults = filterProducts(products, filters, context.exclusions);
  const lastReply = messages.findLast((m) => m.role === "assistant")?.id;
  const filterNames: Record<string, string> = {
    minPrice: "From $",
    maxPrice: "Under $",
    sleeveLength: "Sleeves",
    vibe: "Style",
    sort: "Sort",
  };
  async function send(text = query) {
    if (!text.trim() || busy) return;
    setQuery("");
    setBusy(true);
    setError(null);
    const id = String(++nextMessage.current);
    setMessages((m) => [...m, { id, role: "user", content: text }]);
    try {
      const result = await searchProducts(text, filters, context);
      setFilters(result.filters);
      setContext({
        semanticQuery: result.semanticQuery,
        exclusions: result.exclusions,
      });
      setInterpretationSource(result.interpretationSource);
      setMessages((m) => [
        ...m,
        {
          id: `${id}-reply`,
          role: "assistant",
          content: result.reply,
          productIds: result.products.map((p) => p.id),
        },
      ]);
    } catch {
      setError(
        "Could not search the edit. Your message is preserved; please try again.",
      );
      setQuery(text);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <View style={{ ...ui.content, paddingBottom: 12, gap: 10 }}>
          <View style={{ ...ui.row, justifyContent: "space-between" }}>
            <Text style={[ui.heading, { flex: 1 }]}>
              Find your kind of thing.
            </Text>
            <IconButton
              name="sliders"
              label="Open fashion filters"
              onPress={() => router.push("/filters")}
            />
          </View>
          <Text style={ui.muted}>
            A conversation about what feels like you. ·{" "}
            {interpretationSource === "server"
              ? "AI interpretation · Sample catalog"
              : interpretationSource === "local"
                ? "Local search · Sample catalog"
                : "Sample catalog"}
          </Text>
          <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
            {Object.entries(filters)
              .filter(([, v]) =>
                Array.isArray(v) ? v.length : v !== undefined,
              )
              .map(([key, value]) => (
                <FilterChip
                  key={key}
                  label={`${filterNames[key] ?? key}: ${Array.isArray(value) ? value.join(", ") : value}`}
                  selected
                  onPress={() => setFilters({ ...filters, [key]: undefined })}
                />
              ))}
          </ScrollView>
        </View>
        <ScrollView
          ref={list}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 22, gap: 24 }}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            list.current?.scrollToEnd({ animated: true })
          }
        >
          {!messages.length && (
            <>
              <Text style={[ui.title, { marginTop: 20 }]}>
                Less searching.{"\n"}
                <Text style={{ fontStyle: "italic", color: colors.olive }}>
                  More “that’s me.”
                </Text>
              </Text>
              <Text style={ui.muted}>
                Tell me the place, the feeling, the budget. We’ll find your
                starting point.
              </Text>
              {examples.map((e) => (
                <Button
                  key={e}
                  title={e}
                  secondary
                  onPress={() => {
                    void send(e);
                  }}
                />
              ))}
            </>
          )}
          {!messages.length &&
            Object.values(filters).some((v) =>
              Array.isArray(v) ? v.length > 0 : v !== undefined,
            ) && (
              <SearchResults
                products={currentResults}
                title="Your filtered edit"
              />
            )}
          {messages.map((m) => (
            <View key={m.id} style={{ gap: 16 }}>
              <View
                style={
                  m.role === "user"
                    ? {
                        ...ui.panel,
                        backgroundColor: colors.sage,
                        marginLeft: 28,
                      }
                    : { gap: 8 }
                }
              >
                <Text style={ui.eyebrow}>
                  {m.role === "user" ? "YOU" : "✧ YOUR STYLE COMPANION"}
                </Text>
                <Text style={ui.body}>{m.content}</Text>
              </View>
              {m.productIds && (
                <SearchResults
                  products={
                    m.id === lastReply
                      ? currentResults
                      : m.productIds.flatMap((id) => {
                          const product = products.find((p) => p.id === id);
                          return product ? [product] : [];
                        })
                  }
                  title={m.id === lastReply ? "Your current edit" : undefined}
                />
              )}
            </View>
          ))}
          {busy && (
            <ActivityIndicator
              color={colors.olive}
              accessibilityLabel="Finding your edit"
            />
          )}
          {error && (
            <Text
              accessibilityRole="alert"
              style={{ ...ui.body, color: colors.error }}
            >
              {error}
            </Text>
          )}
        </ScrollView>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          onSubmit={() => {
            void send();
          }}
          style={{
            padding: 16,
            borderTopWidth: 1,
            borderTopColor: colors.line,
          }}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}
