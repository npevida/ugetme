import { editorialBoards, products, curators } from "@/data/catalog";
import { Board, Curator, Product, ProductSearchFilters } from "@/types/models";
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
): Product[] {
  const result = catalog.filter((p) => {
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
}
export interface SearchService {
  searchProducts(
    query: string,
    filters: ProductSearchFilters,
  ): Promise<SearchResult>;
}
export function extractFilters(query: string): ProductSearchFilters {
  const q = query.toLowerCase();
  const f: ProductSearchFilters = {};
  const budget = q.match(/(?:under|below|less than|budget(?: of)?)\s*\$?(\d+)/);
  if (budget) f.maxPrice = Number(budget[1]);
  if (/black/.test(q)) f.color = ["Black"];
  if (/\btops?\b/.test(q)) f.category = ["Tops"];
  if (/dress\b/.test(q)) f.category = ["Dresses"];
  if (/work|office/.test(q)) f.occasion = ["Work"];
  if (/miami|rooftop|dinner|bar|going out/.test(q)) f.occasion = ["Going Out"];
  if (/vacation|holiday|beach/.test(q)) f.occasion = ["Vacation"];
  if (/linen/.test(q)) f.material = ["Linen"];
  if (/neutral/.test(q)) f.vibe = ["Warm neutrals"];
  return f;
}
export const searchService: SearchService = {
  async searchProducts(query, previous) {
    const filters = { ...previous, ...extractFilters(query) };
    const catalog = await catalogRepository.listProducts();
    const found = filterProducts(catalog, filters);
    return {
      products: found,
      filters,
      reply: found.length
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
): Promise<SearchResult>;
export async function searchProducts(
  input: string | ProductSearchFilters,
  previous: ProductSearchFilters = {},
): Promise<Product[] | SearchResult> {
  if (typeof input === "string")
    return searchService.searchProducts(input, previous);
  return filterProducts(await catalogRepository.listProducts(), input);
}
