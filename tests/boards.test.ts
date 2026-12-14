/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import { products } from "../src/data/catalog";
import { searchProducts } from "../src/services/catalog";
import {
  applyBoardAction,
  boardService,
  normalizeBoard,
  productItem,
  publishErrors,
  validRetailerUrl,
} from "../src/features/boards/services/boardService";
import { boardAssistantService } from "../src/features/boards/services/boardAssistantService";
import { getBoardCompletionSuggestions } from "../src/features/boards/services/boardRecommendationService";

test("old saved boards retain products and ownership during migration", () => {
  const board = normalizeBoard({
    id: "old",
    title: "My summer",
    owned: true,
    items: [{ productId: "p1", addedAt: "2026-01-01" }],
  });
  assert.equal(board.items[0].type, "product");
  assert.equal(board.ownerId, "me");
  assert.equal(board.visibility, "private");
  assert.equal(board.status, "draft");
  assert.deepEqual(normalizeBoard(board), board);
  assert.throws(() =>
    normalizeBoard({
      id: "bad",
      title: "Bad item",
      items: [{ type: "inspiration", productId: "fake" }],
    }),
  );
});

test("structured keyword search combines all constraints", async () => {
  const found = await searchProducts({
    query: "bag",
    category: ["Bags"],
    color: ["Tan"],
    brand: ["Mango"],
    retailer: ["Mango"],
    minPrice: 50,
    maxPrice: 150,
    occasion: ["Vacation"],
    vibe: ["Warm neutrals"],
    fit: ["Relaxed"],
    material: ["Raffia"],
  });
  assert.ok(found.length);
  assert.ok(
    found.every(
      (p) =>
        p.name.includes("bag") && p.price <= 150 && p.colors.includes("Tan"),
    ),
  );
  assert.equal((await searchProducts({ query: "no such item" })).length, 0);
});

test("Italy prompt produces a title, restrained style direction, and optional suggestions", async () => {
  const vibe = await boardAssistantService.interpretVibe(
    "Summer in Italy but not overly feminine.",
  );
  assert.equal(vibe.titleSuggestion, "An Italian Summer");
  assert.ok(!vibe.vibes.includes("Feminine details"));
  const suggestions = await boardAssistantService.suggestForVibe(vibe);
  assert.ok(suggestions.length >= 4);
  assert.ok(suggestions.every((p) => products.some((c) => c.id === p.id)));
});

test("assistant obeys bag budget and never mutates the board", async () => {
  const board = boardService.create({ items: [productItem("p18")] });
  const before = JSON.stringify(board);
  const result = await boardAssistantService.respond({
    board,
    message: "add a bag under $150",
  });
  assert.ok(result.suggestedProducts.length >= 2);
  assert.ok(
    result.suggestedProducts.every(
      (p) => p.attributes.category.includes("Bags") && p.price < 150,
    ),
  );
  assert.equal(JSON.stringify(board), before);
  assert.equal(board.items.length, 1);
  const accepted = applyBoardAction(board, {
    type: "add_product",
    productId: result.suggestedProducts[0].id,
  });
  assert.equal(accepted.items.length, 2);
  assert.equal(
    applyBoardAction(accepted, {
      type: "add_product",
      productId: result.suggestedProducts[0].id,
    }).items.length,
    2,
  );
});

test("accessory suggestions exclude gold, and replacement requires explicit action", async () => {
  const board = boardService.create({
    items: [
      productItem("p2"),
      {
        id: "photo",
        type: "inspiration",
        imageUri: "file:///photo.jpg",
        addedAt: "2026-10-01",
      },
    ],
  });
  const accessories = await boardAssistantService.respond({
    board,
    message: "add accessories but nothing gold",
  });
  assert.ok(accessories.suggestedProducts.length);
  assert.ok(
    accessories.suggestedProducts.every(
      (p) =>
        p.attributes.category.includes("Jewelry") && !p.colors.includes("Gold"),
    ),
  );
  const result = await boardAssistantService.respond({
    board,
    message: "I hate the dress",
  });
  const action = result.suggestedActions?.find(
    (a) => a.type === "replace_product",
  );
  assert.ok(action);
  assert.equal(
    board.items[0].type === "product" && board.items[0].productId,
    "p2",
  );
  const changed = applyBoardAction(board, action);
  assert.deepEqual(changed.items[1], board.items[1]);
  assert.equal(
    changed.items[0].type === "product" && changed.items[0].productId,
    action.newProductId,
  );
});

test("fill suggests 2–4 choices for each missing finishing category", async () => {
  const board = boardService.create({
    items: [productItem("p18"), productItem("p12")],
  });
  const suggestions = await getBoardCompletionSuggestions(board);
  assert.deepEqual(
    suggestions.map((g) => g.category),
    ["Shoes", "Jewelry", "Outerwear"],
  );
  assert.ok(
    suggestions.every((g) => g.products.length >= 2 && g.products.length <= 4),
  );
  assert.equal(board.items.length, 2);
  assert.deepEqual(await getBoardCompletionSuggestions(board), suggestions);
});

test("publish validates title, description, cover, tags, and public visibility", () => {
  const board = boardService.create({ title: " " });
  assert.equal(publishErrors(board, products).length, 5);
  const inspiration = {
    id: "photo",
    type: "inspiration" as const,
    imageUri: "file:///photo.jpg",
    addedAt: "2026-10-01",
  };
  const publishable = {
    ...board,
    title: "Quiet summer",
    description: "An understated edit.",
    items: [inspiration],
    coverImage: inspiration.imageUri,
    vibes: ["Minimal"],
    visibility: "public" as const,
  };
  assert.deepEqual(publishErrors(publishable, products), []);
  assert.ok(
    publishErrors({ ...publishable, items: [] }, products).includes(
      "Choose a cover from this board.",
    ),
  );
  assert.equal(validRetailerUrl("javascript:alert(1)"), false);
  assert.equal(validRetailerUrl("https://www.cos.com"), true);
});

test("a mixed saved board keeps inspiration separate through serialization", () => {
  const board = boardService.create({
    sourceBoardId: "b1",
    items: [
      productItem("p9"),
      {
        id: "ref",
        type: "inspiration",
        imageUri: "file:///reference.jpg",
        addedAt: "2026-10-01",
      },
    ],
  });
  assert.deepEqual(
    normalizeBoard(JSON.parse(JSON.stringify(board))),
    normalizeBoard(board),
  );
  const photo = board.items[1];
  assert.ok(!("productId" in photo));
});

test("a blank board receives at least two options in every completion category", async () => {
  const suggestions = await getBoardCompletionSuggestions(
    boardService.create(),
  );
  assert.ok(suggestions.length >= 4);
  assert.ok(
    suggestions.every(
      (group) => group.products.length >= 2 && group.products.length <= 4,
    ),
  );
});
