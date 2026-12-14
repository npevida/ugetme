import { catalogRepository, filterProducts } from "@/services/catalog";
import type { Product, ProductSearchFilters } from "@/types/models";
import type { Board, BoardAction, VibeInterpretation } from "../types/board";
export interface BoardAssistantRequest {
  board: Board;
  message: string;
}
export interface BoardAssistantResponse {
  responseText: string;
  suggestedProducts: Product[];
  suggestedActions?: BoardAction[];
}
export interface InspirationMetadata {
  vibes: string[];
  colors: string[];
  suggestedCategories: string[];
}
export interface BoardAssistantService {
  interpretVibe(prompt: string): Promise<VibeInterpretation>;
  interpretInspiration(imageUris: string[]): Promise<InspirationMetadata>;
  suggestForVibe(interpretation: VibeInterpretation): Promise<Product[]>;
  respond(request: BoardAssistantRequest): Promise<BoardAssistantResponse>;
}
export function messageFilters(message: string): ProductSearchFilters {
  const q = message.toLowerCase();
  const f: ProductSearchFilters = {};
  const categories: [RegExp, string][] = [
    [/\b(shoes?|heels?|sandals?|sneakers?|flats?)\b/, "Shoes"],
    [/\b(bags?|handbags?)\b/, "Bags"],
    [/\b(dress|dresses)\b/, "Dresses"],
    [/\b(tops?|shirts?|tank)\b/, "Tops"],
    [/\bskirts?\b/, "Skirts"],
    [/\b(pants?|trousers?)\b/, "Pants"],
    [/\b(jewelry|earrings?|accessories|hoops?)\b/, "Jewelry"],
    [/\b(jackets?|outerwear|cardigans?|outer layer)\b/, "Outerwear"],
  ];
  for (const [pattern, category] of categories)
    if (pattern.test(q)) f.category = [...(f.category ?? []), category];
  const price = q.match(
    /(?:under|below|less than|up to)\s*\$?\s*(\d+(?:\.\d+)?)/,
  );
  if (price) f.maxPrice = Number(price[1]);
  for (const color of [
    "Black",
    "White",
    "Cream",
    "Tan",
    "Red",
    "Brown",
    "Olive",
    "Silver",
    "Gold",
  ]) {
    if (
      new RegExp(`\\b${color}\\b`, "i").test(q) &&
      !new RegExp(`(?:no|nothing|without|not)\\s+${color}`, "i").test(q)
    )
      f.color = [...(f.color ?? []), color];
  }
  return f;
}
function preferredVibes(q: string): string[] {
  if (/(?:not|less|overly|too)\s+(?:overly\s+)?feminine/.test(q))
    return ["Minimal basics", "Relaxed tailoring"];
  if (/feminine/.test(q)) return ["Feminine details"];
  if (/office|work|copenhagen/.test(q))
    return ["Relaxed tailoring", "Minimal basics"];
  return ["Warm neutrals", "Minimal basics"];
}
export const boardAssistantService: BoardAssistantService = {
  async interpretVibe(prompt) {
    const q = prompt.toLowerCase();
    const filters = messageFilters(prompt);
    return {
      originalPrompt: prompt,
      titleSuggestion: /ibiza/.test(q)
        ? "Ibiza After Dark"
        : /italy/.test(q)
          ? "An Italian Summer"
          : /france/.test(q)
            ? "South of Somewhere"
            : /office|work/.test(q)
              ? "Office, Effortlessly"
              : /copenhagen/.test(q)
                ? "Copenhagen, Your Way"
                : /miami/.test(q)
                  ? "Miami After Hours"
                  : prompt.trim().slice(0, 65),
      occasions: /office|work/.test(q)
        ? ["Work"]
        : /dinner|ibiza|miami/.test(q)
          ? ["Going Out", "Vacation"]
          : ["Vacation"],
      vibes: preferredVibes(q),
      colors: filters.color ?? ["Cream", "Tan", "Black"],
      categories: filters.category ?? ["Dresses", "Shoes", "Bags", "Jewelry"],
      pricePreference: filters.maxPrice ?? null,
    };
  },
  async interpretInspiration() {
    return {
      vibes: ["Minimal basics", "Warm neutrals"],
      colors: ["Cream", "Tan", "Red"],
      suggestedCategories: ["Dresses", "Bags", "Shoes"],
    };
  },
  async suggestForVibe(vibe) {
    const catalog = await catalogRepository.listProducts();
    return vibe.categories.flatMap((category) => {
      const matching = filterProducts(catalog, {
        category: [category],
        maxPrice: vibe.pricePreference ?? undefined,
      });
      return matching
        .sort((a, b) => {
          const score = (p: Product) =>
            p.attributes.vibe.filter((v) => vibe.vibes.includes(v)).length * 3 +
            p.colors.filter((c) => vibe.colors.includes(c)).length +
            p.attributes.occasion.filter((o) => vibe.occasions.includes(o))
              .length;
          return score(b) - score(a);
        })
        .slice(0, 2);
    });
  },
  async respond({ board, message }) {
    const q = message.toLowerCase();
    const filters = messageFilters(message);
    const catalog = await catalogRepository.listProducts();
    const existing = catalog.filter((p) =>
      board.items.some((i) => i.type === "product" && i.productId === p.id),
    );
    const replacement = /better|replace|hate|instead/.test(q)
      ? existing.find(
          (p) =>
            !filters.category ||
            p.attributes.category.some((c) => filters.category?.includes(c)),
        )
      : undefined;
    if (/cheaper/.test(q)) {
      const expensive = [...existing].sort((a, b) => b.price - a.price)[0];
      if (expensive) {
        filters.maxPrice = Math.min(
          filters.maxPrice ?? Infinity,
          expensive.price - 1,
        );
        filters.category ??= expensive.attributes.category;
      }
    }
    if (/feminine|basic|dressy/.test(q))
      filters.vibe = /less dressy|too basic/.test(q)
        ? ["Relaxed tailoring", "Warm neutrals"]
        : preferredVibes(q);
    let matches = filterProducts(catalog, filters).filter(
      (p) => !existing.some((e) => e.id === p.id),
    );
    if (/(?:nothing|no|without|not)\s+gold/.test(q))
      matches = matches.filter(
        (p) =>
          ![...p.colors, ...p.attributes.material, p.name].some((v) =>
            /gold/i.test(v),
          ),
      );
    const suggestedProducts = matches.slice(0, 6);
    const suggestedActions: BoardAction[] = suggestedProducts.map((p) =>
      replacement
        ? {
            type: "replace_product",
            oldProductId: replacement.id,
            newProductId: p.id,
          }
        : { type: "add_product", productId: p.id },
    );
    if (/feminine|basic|dressy/.test(q))
      suggestedActions.push({
        type: "update_vibe",
        vibes: filters.vibe ?? board.vibes,
      });
    if (/hate|remove/.test(q) && replacement)
      suggestedActions.push({
        type: "remove_product",
        productId: replacement.id,
      });
    return {
      responseText: suggestedProducts.length
        ? `${replacement ? `Alternatives to ${replacement.name}. ` : "A few pieces to try. "}${filters.maxPrice !== undefined ? `Each is under $${filters.maxPrice}. ` : ""}Choose what feels right; your board stays as it is until you decide.`
        : "No new pieces match in this sample catalog. Try another category or a broader budget.",
      suggestedProducts,
      suggestedActions,
    };
  },
};
