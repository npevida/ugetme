import { catalogRepository, filterProducts } from "@/services/catalog";
import type { Product } from "@/types/models";
import type { Board } from "../types/board";
export interface BoardSuggestion {
  category: string;
  reason: string;
  products: Product[];
}
export interface BoardRecommendationService {
  getBoardCompletionSuggestions(board: Board): Promise<BoardSuggestion[]>;
}
export const boardRecommendationService: BoardRecommendationService = {
  async getBoardCompletionSuggestions(board) {
    const catalog = await catalogRepository.listProducts();
    const current = catalog.filter((p) =>
      board.items.some((i) => i.type === "product" && i.productId === p.id),
    );
    const categories = new Set(current.flatMap((p) => p.attributes.category));
    const required = categories.has("Dresses")
      ? ["Shoes", "Bags", "Jewelry", "Outerwear"]
      : ["Tops", "Pants", "Shoes", "Bags", "Jewelry", "Outerwear"];
    return required
      .filter(
        (c) =>
          !categories.has(c) &&
          !(
            c === "Pants" &&
            (categories.has("Skirts") || categories.has("Bottoms"))
          ),
      )
      .map((category) => ({
        category,
        reason: `A ${category.toLowerCase()} option to bring the look together.`,
        products: filterProducts(catalog, { category: [category] })
          .filter((p) => !current.some((c) => c.id === p.id))
          .sort((a, b) => {
            const score = (p: Product) =>
              p.attributes.vibe.filter((v) => board.vibes.includes(v)).length;
            return score(b) - score(a);
          })
          .slice(0, 4),
      }))
      .filter((s) => s.products.length);
  },
};
export const getBoardCompletionSuggestions =
  boardRecommendationService.getBoardCompletionSuggestions;
