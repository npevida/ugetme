export type BoardLayoutStyle =
  "editorial" | "grid" | "hero" | "outfit" | "scrapbook";
export interface BoardItemPosition {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
}
interface ItemBase {
  id: string;
  addedAt: string;
  position?: BoardItemPosition;
}
export interface ProductBoardItem extends ItemBase {
  type: "product";
  productId: string;
}
export interface InspirationItem extends ItemBase {
  type: "inspiration";
  imageUri: string;
  sourceUrl?: string;
  label?: string;
}
export type BoardItem = ProductBoardItem | InspirationItem;
export interface Board {
  id: string;
  title: string;
  description: string;
  ownerId: string;
  curatorId: string;
  category: string;
  owned: boolean;
  visibility: "private" | "public";
  status: "draft" | "published";
  layoutStyle: BoardLayoutStyle;
  coverImage?: string;
  vibes: string[];
  items: BoardItem[];
  createdAt: string;
  updatedAt: string;
  showOnProfile: boolean;
  allowRemix: boolean;
  sourceBoardId?: string;
}
export interface VibeInterpretation {
  originalPrompt: string;
  titleSuggestion: string;
  occasions: string[];
  vibes: string[];
  colors: string[];
  categories: string[];
  pricePreference: number | null;
}
export type BoardAction =
  | { type: "add_product"; productId: string }
  | { type: "remove_product"; productId: string }
  | { type: "replace_product"; oldProductId: string; newProductId: string }
  | { type: "update_vibe"; vibes: string[] };
