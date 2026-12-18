/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import { readFile, readdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { createSearchIntentClient } from "../src/services/ai-search";
import { filterProducts, searchProducts } from "../src/services/catalog";
import { emptyExclusions } from "../src/types/search-intent";
import { products } from "../src/data/catalog";

const request = {
  message: "black top under $150",
  currentFilters: { size: ["M"] },
};
test("missing backend URL uses the local interpreter without a fetch", async () => {
  let calls = 0;
  const interpret = createSearchIntentClient({
    fetch: async () => {
      calls++;
      throw new Error("must not be called");
    },
  });
  const result = await interpret(request);
  assert.equal(calls, 0);
  assert.equal(result.source, "local");
  assert.deepEqual(result.filters, {
    size: ["M"],
    color: ["Black"],
    category: ["Tops"],
    maxPrice: 150,
  });
});

test("network, HTTP, JSON, and schema failures gracefully use local filters", async () => {
  const failures: (typeof fetch)[] = [
    async () => {
      throw new Error("offline");
    },
    async () => new Response("unavailable", { status: 503 }),
    async () => new Response("not JSON"),
    async () => Response.json({ filters: {}, productIds: ["invented"] }),
  ];
  for (const fetch of failures) {
    const result = await createSearchIntentClient({
      baseUrl: "http://localhost:3001",
      fetch,
    })(request);
    assert.equal(result.source, "local");
    assert.equal(result.filters.maxPrice, 150);
    assert.deepEqual(result.filters.size, ["M"]);
  }
});

test("a slow backend is aborted and falls back locally", async () => {
  const fetch: typeof globalThis.fetch = async (_url, options) =>
    new Promise((_resolve, reject) =>
      options?.signal?.addEventListener("abort", () =>
        reject(new Error("aborted")),
      ),
    );
  const result = await createSearchIntentClient({
    baseUrl: "http://localhost:3001",
    fetch,
    timeoutMs: 5,
  })(request);
  assert.equal(result.source, "local");
});

test("fallback refinements preserve budget, context, and exclusions while replacing Black with Cream", async () => {
  const interpret = createSearchIntentClient();
  const first = await interpret({
    message: "Miami dinner under $200, nothing gold",
  });
  const second = await interpret({
    message: "less formal",
    currentFilters: first.filters,
    previousSemanticQuery: first.semanticQuery,
    currentExclusions: first.exclusions,
  });
  const third = await interpret({
    message: "actually make it black",
    currentFilters: second.filters,
    previousSemanticQuery: second.semanticQuery,
    currentExclusions: second.exclusions,
  });
  const fourth = await interpret({
    message: "actually make it cream instead",
    currentFilters: third.filters,
    previousSemanticQuery: third.semanticQuery,
    currentExclusions: third.exclusions,
  });
  assert.equal(fourth.filters.maxPrice, 200);
  assert.deepEqual(fourth.filters.occasion, ["Going Out"]);
  assert.deepEqual(fourth.filters.color, ["Cream"]);
  assert.deepEqual(fourth.exclusions.colors, ["Gold"]);
  assert.match(fourth.semanticQuery, /less formal/);
});

test("negative constraints are applied by the catalog, including gold-plated materials and bodycon", () => {
  const exclusions = {
    ...emptyExclusions(),
    colors: ["Gold"],
    fits: ["Bodycon"],
  };
  const bodycon = {
    ...products[1],
    id: "test-bodycon",
    attributes: { ...products[1].attributes, fit: ["Bodycon"] },
  };
  const result = filterProducts([...products, bodycon], {}, exclusions);
  assert.ok(result.length);
  assert.ok(
    result.every(
      (p) =>
        !p.colors.includes("Gold") &&
        !p.attributes.material.includes("Gold plated") &&
        !p.attributes.fit.includes("Bodycon"),
    ),
  );
  assert.ok(result.some((p) => p.attributes.fit.includes("Fitted")));
});

test("catalog uses server filters and assistant text; all results still come from the local catalog", async () => {
  const previousUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  const originalFetch = globalThis.fetch;
  try {
    process.env.EXPO_PUBLIC_API_BASE_URL = "http://localhost:3001/";
    globalThis.fetch = async (url, init) => {
      assert.equal(url, "http://localhost:3001/api/search/interpret");
      const body = JSON.parse(String(init?.body));
      assert.equal(body.previousSemanticQuery, "understated dinner");
      return Response.json({
        filters: { maxPrice: 150, category: ["Bags"] },
        exclusions: emptyExclusions(),
        semanticQuery: "understated dinner bag",
        userFacingResponse: "Let’s keep the bag understated and under $150.",
      });
    };
    const result = await searchProducts(
      "a bag",
      { maxPrice: 150 },
      { semanticQuery: "understated dinner" },
    );
    assert.equal(result.interpretationSource, "server");
    assert.equal(
      result.reply,
      "Let’s keep the bag understated and under $150.",
    );
    assert.ok(result.products.length);
    assert.ok(
      result.products.every(
        (p) =>
          p.price <= 150 &&
          p.attributes.category.includes("Bags") &&
          products.some((source) => source.id === p.id),
      ),
    );
  } finally {
    globalThis.fetch = originalFetch;
    if (previousUrl === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL;
    else process.env.EXPO_PUBLIC_API_BASE_URL = previousUrl;
  }
});

test("Expo source never references the secret, imports the OpenAI SDK, or imports server modules", async () => {
  async function walk(directory: string): Promise<string[]> {
    const entries = await readdir(directory, { withFileTypes: true });
    return (
      await Promise.all(
        entries.map((e) =>
          e.isDirectory()
            ? walk(join(directory, e.name))
            : [join(directory, e.name)],
        ),
      )
    ).flat();
  }
  for (const path of await walk(resolve("src"))) {
    if (!/\.[jt]sx?$/.test(path)) continue;
    const source = await readFile(path, "utf8");
    assert.doesNotMatch(
      source,
      /OPENAI_API_KEY|(?:from\s*|import\s*\(|require\s*\()\s*["']openai(?:\/|["'])|(?:from\s*|import\s*\(|require\s*\()\s*["'][^"']*server\//,
      path,
    );
  }
  const ignore = await readFile(".gitignore", "utf8");
  assert.match(ignore, /^\.env$/m);
  assert.match(ignore, /^!\.env.example$/m);
});


test("offline material refinements remove conflicting positive and negative constraints", async () => {
  const interpret = createSearchIntentClient();
  const first = await interpret({ message: "linen under $180" });
  const second = await interpret({
    message: "nothing linen",
    currentFilters: first.filters,
    currentExclusions: first.exclusions,
  });
  assert.deepEqual(second.filters.material, []);
  assert.deepEqual(second.exclusions.materials, ["Linen"]);
  assert.equal(second.filters.maxPrice, 180);
  const third = await interpret({
    message: "actually linen is fine",
    currentFilters: second.filters,
    currentExclusions: second.exclusions,
  });
  assert.deepEqual(third.filters.material, ["Linen"]);
  assert.deepEqual(third.exclusions.materials, []);
  assert.equal(third.filters.maxPrice, 180);
});
