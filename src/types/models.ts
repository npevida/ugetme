export interface User {
  id: string;
  name: string;
  handle: string;
}
export interface ProductImage {
  uri: string;
  alt: string;
}
export interface Brand {
  id: string;
  name: string;
  independent: boolean;
}
export interface Retailer {
  id: string;
  name: string;
  url: string;
}
export interface ProductSearchFilters {
  query?: string;
  category?: string[];
  minPrice?: number;
  maxPrice?: number;
  size?: string[];
  color?: string[];
  brand?: string[];
  retailer?: string[];
  occasion?: string[];
  vibe?: string[];
  fit?: string[];
  length?: string[];
  neckline?: string[];
  sleeveLength?: string[];
  material?: string[];
  availability?: string[];
  sort?: "recommended" | "price-low" | "price-high";
}
export interface Product {
  id: string;
  name: string;
  brand: Brand;
  retailer: Retailer;
  price: number;
  productUrl?: string;
  affiliateUrl?: string;
  images: ProductImage[];
  description: string;
  sizes: string[];
  colors: string[];
  attributes: Required<
    Pick<
      ProductSearchFilters,
      | "category"
      | "occasion"
      | "vibe"
      | "fit"
      | "length"
      | "neckline"
      | "sleeveLength"
      | "material"
      | "availability"
    >
  >;
}
export type { Board, BoardItem } from "@/features/boards/types/board";
export interface Curator {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  bio: string;
  followers: number;
}
export interface SearchMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  productIds?: string[];
}
export type {
  ShoppingIntent,
  ShoppingExclusions,
  InterpretSearchRequest,
} from "./search-intent";
export interface SearchSession {
  id: string;
  messages: SearchMessage[];
  filters: ProductSearchFilters;
  semanticQuery?: string;
  exclusions?: import("./search-intent").ShoppingExclusions;
}
export interface TasteProfile {
  userId: string;
  dimensions: { name: string; score: number }[];
}
export interface SavedItem {
  id: string;
  kind: "product" | "board";
  savedAt: string;
}
