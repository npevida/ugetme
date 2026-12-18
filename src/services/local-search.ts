import type { ProductSearchFilters } from "@/types/models";
import { emptyExclusions } from "@/types/search-intent";
import type {
  InterpretSearchRequest,
  ShoppingIntent,
} from "@/types/search-intent";

// Retained regex interpreter: deliberately modest, deterministic, and offline.
export function extractFilters(query: string): ProductSearchFilters {
  const q = query.toLowerCase();
  const f: ProductSearchFilters = {};
  const budget = q.match(/(?:under|below|less than|budget(?: of)?)\s*\$?(\d+)/);
  if (budget) f.maxPrice = Number(budget[1]);
  for (const color of [
    "Black",
    "Cream",
    "White",
    "Red",
    "Tan",
    "Brown",
    "Olive",
    "Gold",
    "Silver",
  ]) {
    if (
      new RegExp(`\\b${color}\\b`, "i").test(q) &&
      !new RegExp(`(?:nothing|no|not|without)\\s+${color}`, "i").test(q)
    )
      f.color = [color];
  }
  if (/\btops?\b/.test(q)) f.category = ["Tops"];
  if (/dress\b/.test(q)) f.category = ["Dresses"];
  if (/\bbags?\b/.test(q)) f.category = ["Bags"];
  if (/\b(shoes?|heels?|sandals?)\b/.test(q)) f.category = ["Shoes"];
  if (/\b(jewelry|earrings?|accessories)\b/.test(q)) f.category = ["Jewelry"];
  if (/work|office/.test(q)) f.occasion = ["Work"];
  if (/miami|rooftop|dinner|bar|going out/.test(q)) f.occasion = ["Going Out"];
  if (/vacation|holiday|beach/.test(q)) f.occasion = ["Vacation"];
  if (/linen/.test(q) && !/(?:nothing|no|not|without)\s+linen/.test(q))
    f.material = ["Linen"];
  if (/neutral/.test(q)) f.vibe = ["Warm neutrals"];
  if (/cheaper/.test(q)) f.sort = "price-low";
  return f;
}
export function localSearchIntent(
  request: InterpretSearchRequest,
): ShoppingIntent {
  const extracted = extractFilters(request.message);
  const filters = {
    ...request.currentFilters,
    ...extracted,
  };
  const exclusions = { ...(request.currentExclusions ?? emptyExclusions()) };
  const q = request.message.toLowerCase();
  const negative = (term: string) =>
    new RegExp(`(?:nothing|no|not|without)\\s+${term}`, "i").test(q);
  const excludedColors = [
    "Black",
    "Cream",
    "White",
    "Red",
    "Tan",
    "Brown",
    "Olive",
    "Gold",
    "Silver",
  ].filter(negative);
  exclusions.colors = [...new Set([...exclusions.colors, ...excludedColors])];
  if (negative("bodycon"))
    exclusions.fits = [...new Set([...exclusions.fits, "Bodycon"])];
  if (negative("linen"))
    exclusions.materials = [...new Set([...exclusions.materials, "Linen"])];
  // Explicit material refinements must not leave contradictory positive filters.
  if (extracted.material)
    exclusions.materials = exclusions.materials.filter(
      (material) => !extracted.material?.includes(material),
    );
  if (negative("linen") && filters.material)
    filters.material = filters.material.filter((material) => material !== "Linen");
  // A positive color change replaces the prior color and lifts its old exclusion.
  if (filters.color && extracted.color)
    exclusions.colors = exclusions.colors.filter(
      (c) => !filters.color?.includes(c),
    );
  if (excludedColors.length && filters.color)
    filters.color = filters.color.filter((c) => !excludedColors.includes(c));
  return {
    filters,
    exclusions,
    semanticQuery: [request.previousSemanticQuery, request.message.trim()]
      .filter(Boolean)
      .join("; ")
      .slice(-4000),
    userFacingResponse:
      "I’m using the local sample edit to find pieces for this mood. Refine the category, color, or budget whenever you like.",
  };
}
