/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import { products } from "../src/data/catalog";
import {
  extractFilters,
  filterProducts,
  searchProducts,
} from "../src/services/catalog";

// Keep this regression suite offline even when a developer has exported an API URL.
process.env.EXPO_PUBLIC_API_BASE_URL = "";

test("extracts the rooftop dinner occasion and budget", () => {
  assert.deepEqual(
    extractFilters("I'm going to a rooftop dinner in Miami, under $150"),
    { maxPrice: 150, occasion: ["Going Out"] },
  );
});
test("finds the black bar top and preserves context in a refinement", async () => {
  const first = await searchProducts(
    "A black top I can wear with jeans to a bar",
    {},
  );
  assert.deepEqual(
    first.products.map((p) => p.id),
    ["p4"],
  );
  const refined = await searchProducts("Under $70 please", first.filters);
  assert.equal(refined.products.length, 0);
  assert.deepEqual(refined.filters.category, ["Tops"]);
  assert.deepEqual(refined.filters.color, ["Black"]);
});
test("combines manual and extracted filters", async () => {
  const result = await searchProducts("black top under $150", {
    size: ["M"],
    material: ["Cotton"],
    retailer: ["DISSH"],
  });
  assert.deepEqual(
    result.products.map((p) => p.id),
    ["p4"],
  );
  assert.deepEqual(result.filters.size, ["M"]);
});
test("matches alternatives within a group and intersects different groups", () => {
  const result = filterProducts(products, {
    color: ["Cream", "Black"],
    category: ["Tops", "Dresses"],
    maxPrice: 150,
  });
  assert.deepEqual(
    result.map((p) => p.id),
    ["p2", "p4", "p18", "p24"],
  );
});
test("sorts by price without mutating the catalog", () => {
  const original = products.map((p) => p.id);
  const sorted = filterProducts(products, { sort: "price-low" });
  assert.equal(sorted[0].id, "p27");
  assert.deepEqual(
    products.map((p) => p.id),
    original,
  );
});
test("all fashion attributes participate in matching", () => {
  const result = filterProducts(products, {
    brand: ["DISSH"],
    fit: ["Fitted"],
    length: ["Regular"],
    neckline: ["Scoop"],
    sleeveLength: ["Long"],
    availability: ["In stock"],
    vibe: ["Minimal basics"],
  });
  assert.deepEqual(
    result.map((p) => p.id),
    ["p4"],
  );
  assert.equal(filterProducts(products, { size: ["XXL"] }).length, 0);
});
