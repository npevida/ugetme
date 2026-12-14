import type { Product } from "@/types/models";
import type {
  Board,
  BoardAction,
  BoardItem,
  BoardLayoutStyle,
} from "../types/board";
export const layoutStyles: { value: BoardLayoutStyle; label: string }[] = [
  { value: "editorial", label: "Editorial Collage" },
  { value: "grid", label: "Clean Grid" },
  { value: "hero", label: "Hero + Supporting" },
  { value: "outfit", label: "Outfit Focus" },
  { value: "scrapbook", label: "Scrapbook" },
];
export const newId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export function productItem(productId: string): BoardItem {
  return {
    id: newId(),
    type: "product",
    productId,
    addedAt: new Date().toISOString(),
  };
}
export interface BoardService {
  create(
    input?: Partial<
      Pick<Board, "title" | "description" | "items" | "vibes" | "sourceBoardId">
    >,
  ): Board;
}
export const boardService: BoardService = {
  create(input = {}) {
    const now = new Date().toISOString();
    return {
      id: `my-${newId()}`,
      title: "Untitled mood",
      description: "",
      ownerId: "me",
      curatorId: "me",
      category: "Everyday",
      owned: true,
      visibility: "private",
      status: "draft",
      layoutStyle: "editorial",
      vibes: [],
      items: [],
      showOnProfile: true,
      allowRemix: false,
      createdAt: now,
      updatedAt: now,
      ...input,
    };
  },
};
// Migrate v1 collections without losing product references or ownership.
export function normalizeBoard(value: unknown): Board {
  if (!value || typeof value !== "object") throw new Error("Invalid board");
  const b = value as Record<string, unknown>;
  if (
    typeof b.id !== "string" ||
    typeof b.title !== "string" ||
    !Array.isArray(b.items)
  )
    throw new Error("Invalid board");
  const owned = b.owned === true;
  const date = typeof b.createdAt === "string" ? b.createdAt : "2026-10-01";
  const items: BoardItem[] = b.items.map((value, index) => {
    if (!value || typeof value !== "object")
      throw new Error("Invalid board item");
    const i = value as Record<string, unknown>;
    const common = {
      id: typeof i.id === "string" ? i.id : `${b.id}-item-${index}`,
      addedAt: typeof i.addedAt === "string" ? i.addedAt : date,
    };
    if (i.type === "inspiration" && typeof i.imageUri === "string")
      return {
        ...common,
        type: "inspiration",
        imageUri: i.imageUri,
        label: typeof i.label === "string" ? i.label : "Inspiration",
        sourceUrl: typeof i.sourceUrl === "string" ? i.sourceUrl : undefined,
      };
    if ((!i.type || i.type === "product") && typeof i.productId === "string")
      return { ...common, type: "product", productId: i.productId };
    throw new Error("Invalid board item");
  });
  return {
    id: b.id,
    title: b.title,
    items,
    owned,
    ownerId:
      typeof b.ownerId === "string"
        ? b.ownerId
        : owned
          ? "me"
          : String(b.curatorId ?? "editorial"),
    curatorId: typeof b.curatorId === "string" ? b.curatorId : "me",
    category: typeof b.category === "string" ? b.category : "Everyday",
    description: typeof b.description === "string" ? b.description : "",
    visibility:
      b.visibility === "public" || (!b.visibility && !owned)
        ? "public"
        : "private",
    status:
      b.status === "published" || (!b.status && !owned) ? "published" : "draft",
    layoutStyle: layoutStyles.some((l) => l.value === b.layoutStyle)
      ? (b.layoutStyle as BoardLayoutStyle)
      : "editorial",
    coverImage: typeof b.coverImage === "string" ? b.coverImage : undefined,
    vibes: Array.isArray(b.vibes)
      ? b.vibes.filter((v): v is string => typeof v === "string")
      : [],
    createdAt: date,
    updatedAt: typeof b.updatedAt === "string" ? b.updatedAt : date,
    showOnProfile: b.showOnProfile !== false,
    allowRemix: b.allowRemix === true,
    sourceBoardId:
      typeof b.sourceBoardId === "string" ? b.sourceBoardId : undefined,
  };
}
export function applyBoardAction(board: Board, action: BoardAction): Board {
  let items = board.items;
  if (
    action.type === "add_product" &&
    !items.some((i) => i.type === "product" && i.productId === action.productId)
  )
    items = [...items, productItem(action.productId)];
  if (action.type === "remove_product")
    items = items.filter(
      (i) => i.type !== "product" || i.productId !== action.productId,
    );
  if (action.type === "replace_product") {
    if (
      items.some(
        (i) => i.type === "product" && i.productId === action.newProductId,
      )
    )
      return board;
    items = items.map((i) =>
      i.type === "product" && i.productId === action.oldProductId
        ? { ...i, productId: action.newProductId }
        : i,
    );
  }
  const changed = {
    ...board,
    items,
    vibes: action.type === "update_vibe" ? action.vibes : board.vibes,
    updatedAt: new Date().toISOString(),
  };
  if (
    board.coverImage &&
    !boardImageUris(changed, []).includes(board.coverImage) &&
    items !== board.items
  ) {
    // Product cover validation is performed against the catalog at publish time.
    if (
      board.items.some(
        (i) => i.type === "inspiration" && i.imageUri === board.coverImage,
      )
    )
      changed.coverImage = undefined;
  }
  return changed;
}
export function boardImageUris(board: Board, products: Product[]): string[] {
  return board.items.flatMap((i) =>
    i.type === "inspiration"
      ? [i.imageUri]
      : (products
          .find((p) => p.id === i.productId)
          ?.images.slice(0, 1)
          .map((image) => image.uri) ?? []),
  );
}
export function validRetailerUrl(value?: string): boolean {
  try {
    const url = new URL(value ?? "");
    return ["https:", "http:"].includes(url.protocol) && !!url.hostname;
  } catch {
    return false;
  }
}
export function publishErrors(board: Board, products: Product[]): string[] {
  return [
    !board.title.trim() && "Add a board title.",
    !board.description.trim() && "Add a description.",
    (!board.coverImage ||
      !boardImageUris(board, products).includes(board.coverImage)) &&
      "Choose a cover from this board.",
    !board.vibes.some((v) => v.trim()) && "Add at least one tag.",
    board.visibility !== "public" && "Published boards must be public.",
  ].filter((v): v is string => typeof v === "string");
}
