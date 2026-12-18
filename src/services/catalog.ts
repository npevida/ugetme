import { editorialBoards, products, curators } from "@/data/catalog";
import { interpretSearchIntent } from "./ai-search";
import type {
  SearchConversationContext,
  ShoppingExclusions,
} from "@/types/search-intent";
import { Board, Curator, Product, ProductSearchFilters } from "@/types/models";
export { extractFilters } from "./local-search";
export interface CatalogRepository {
  listProducts(): Promise<Product[]>;
  listBoards(): Promise<Board[]>;
  listCurators(): Promise<Curator[]>;
}
export const catalogRepository: CatalogRepository = {
  listProducts: async () => products,
  listBoards: async () => editorialBoards,
  listCurators: async () => curators,
};
export function filterProducts(
  catalog: Product[],
  filters: ProductSearchFilters,
  exclusions?: ShoppingExclusions,
): Product[] {
  const result = catalog.filter((p) => {
    const matchesExcluded = (terms: string[], values: string[]) =>
      terms.some((term) =>
        values.some(
          (value) =>
            value.toLowerCase() === term.toLowerCase() ||
            value.toLowerCase().startsWith(`${term.toLowerCase()} `),
        ),
      );
    if (
      exclusions &&
      (matchesExcluded(exclusions.colors, [
        ...p.colors,
        ...p.attributes.material,
      ]) ||
        matchesExcluded(exclusions.brands, [p.brand.name]) ||
        matchesExcluded(exclusions.fits, p.attributes.fit) ||
        matchesExcluded(exclusions.materials, p.attributes.material))
    )
      return false;
    const keyword = filters.query?.trim().toLowerCase();
    if (
      keyword &&
      ![
        p.name,
        p.brand.name,
        p.retailer.name,
        ...p.colors,
        ...Object.values(p.attributes).flat(),
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    )
      return false;
    if (filters.minPrice !== undefined && p.price < filters.minPrice)
      return false;
    if (filters.maxPrice !== undefined && p.price > filters.maxPrice)
      return false;
    const attributes = {
      ...p.attributes,
      size: p.sizes,
      color: p.colors,
      brand: [p.brand.name],
      retailer: [p.retailer.name],
    };
    return Object.entries(attributes).every(([key, values]) => {
      const selected = filters[key as keyof typeof attributes];
      return (
        !selected?.length || selected.some((value) => values.includes(value))
      );
    });
  });
  return filters.sort === "price-low"
    ? result.sort((a, b) => a.price - b.price)
    : filters.sort === "price-high"
      ? result.sort((a, b) => b.price - a.price)
      : result;
}
export interface SearchResult {
  products: Product[];
  filters: ProductSearchFilters;
  reply: string;
  semanticQuery: string;
  exclusions: ShoppingExclusions;
  interpretationSource: "server" | "local";
}
export interface SearchService {
  searchProducts(
    query: string,
    filters: ProductSearchFilters,
    context?: SearchConversationContext,
  ): Promise<SearchResult>;
}
export const searchService: SearchService = {
  async searchProducts(query, previous, context) {
    const intent = await interpretSearchIntent({
      message: query,
      currentFilters: previous,
      previousSemanticQuery: context?.semanticQuery,
      currentExclusions: context?.exclusions,
    });
    const filters = intent.filters;
    const catalog = await catalogRepository.listProducts();
    const found = filterProducts(catalog, filters, intent.exclusions);
    return {
      products: found,
      filters,
      semanticQuery: intent.semanticQuery,
      exclusions: intent.exclusions,
      interpretationSource: intent.source,
      reply:
        intent.source === "server"
          ? intent.userFacingResponse
          : found.length
            ? `A little effortless, a little unexpected. I found ${found.length} pieces for your mood${filters.maxPrice ? `, under $${filters.maxPrice}` : ""}. What would you like to refine?`
            : "No pieces match that combination in our small sample edit. Try removing a filter or broadening your budget.",
    };
  },
};
export function searchProducts(
  filters: ProductSearchFilters,
): Promise<Product[]>;
export function searchProducts(
  query: string,
  filters: ProductSearchFilters,
  context?: SearchConversationContext,
): Promise<SearchResult>;
export async function searchProducts(
  input: string | ProductSearchFilters,
  previous: ProductSearchFilters = {},
  context?: SearchConversationContext,
): Promise<Product[] | SearchResult> {
  if (typeof input === "string")
    return searchService.searchProducts(input, previous, context);
  return filterProducts(await catalogRepository.listProducts(), input);
}
