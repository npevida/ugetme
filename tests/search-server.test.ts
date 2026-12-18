/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import OpenAI from "openai";
import type { AddressInfo } from "node:net";
import { createSearchServer } from "../server/app";
import { createOpenAIInterpreter } from "../server/search-interpreter";
import { modelIntentSchema, type ModelIntent } from "../server/search-schema";
import { emptyExclusions, filterValues } from "../src/types/search-intent";
import type { InterpretSearchRequest } from "../src/types/search-intent";

function modelPatch(overrides: Partial<ModelIntent> = {}): ModelIntent {
  return modelIntentSchema.parse({
    filters: Object.fromEntries(
      Object.keys(filterValues).map((k) => [k, null]),
    ),
    clearFilters: [],
    exclusions: { colors: null, brands: null, fits: null, materials: null },
    semanticQuery: "understated warm-weather dinner outfit",
    userFacingResponse: "Let’s keep this understated for dinner.",
    ...overrides,
  });
}
function mockClient(
  answer: ModelIntent,
  inspect?: (body: Record<string, unknown>) => void,
) {
  return new OpenAI({
    apiKey: "test-key-never-live",
    maxRetries: 0,
    fetch: async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      inspect?.(body);
      return Response.json({
        id: "resp_mock",
        object: "response",
        created_at: 0,
        status: "completed",
        model: "mock-model",
        output: [
          {
            id: "msg_mock",
            type: "message",
            role: "assistant",
            status: "completed",
            content: [
              {
                type: "output_text",
                text: JSON.stringify(answer),
                annotations: [],
              },
            ],
          },
        ],
      });
    },
  });
}

test("Miami dinner under $180, nothing bodycon uses Responses Structured Outputs and excludes Bodycon", async () => {
  const patch = modelPatch();
  patch.filters.maxPrice = 180;
  patch.filters.occasion = ["Going Out"];
  patch.exclusions.fits = ["Bodycon"];
  let inspected = false;
  const interpret = createOpenAIInterpreter(
    mockClient(patch, (body) => {
      const text = body.text as {
        format: {
          type: string;
          strict: boolean;
          schema: Record<string, unknown>;
        };
      };
      assert.equal(text.format.type, "json_schema");
      assert.equal(text.format.strict, true);
      assert.equal(body.store, false);
      assert.match(
        JSON.stringify(body.input),
        /Miami dinner under \$180, nothing bodycon/,
      );
      assert.doesNotMatch(JSON.stringify(body), /test-key-never-live/);
      inspected = true;
    }),
  );
  const result = await interpret({
    message: "Miami dinner under $180, nothing bodycon",
  });
  assert.ok(inspected);
  assert.equal(result.filters.maxPrice, 180);
  assert.deepEqual(result.filters.occasion, ["Going Out"]);
  assert.deepEqual(result.exclusions.fits, ["Bodycon"]);
  assert.ok(!("productIds" in result));
});

test("nothing gold stays negative and preserves earlier brand exclusions", async () => {
  const patch = modelPatch();
  patch.exclusions.colors = ["Gold"];
  patch.exclusions.materials = ["Gold plated"];
  const result = await createOpenAIInterpreter(mockClient(patch))({
    message: "nothing gold",
    currentExclusions: { ...emptyExclusions(), brands: ["COS"] },
  });
  assert.deepEqual(result.exclusions.colors, ["Gold"]);
  assert.deepEqual(result.exclusions.materials, ["Gold plated"]);
  assert.deepEqual(result.exclusions.brands, ["COS"]);
  assert.equal(result.filters.color, undefined);
});

test("less formal preserves budget and occasion, then Black changes to Cream without losing semantic direction", async () => {
  const soften = modelPatch({
    semanticQuery: "understated Miami dinner, elevated but less formal",
  });
  const second = await createOpenAIInterpreter(mockClient(soften))({
    message: "less formal",
    currentFilters: { maxPrice: 200, occasion: ["Going Out"] },
    previousSemanticQuery: "Miami dinner under $200",
  });
  assert.equal(second.filters.maxPrice, 200);
  const black = modelPatch({
    semanticQuery: "black understated Miami dinner outfit, less formal",
  });
  black.filters.color = ["Black"];
  const third = await createOpenAIInterpreter(mockClient(black))({
    message: "actually make it black",
    currentFilters: second.filters,
    previousSemanticQuery: second.semanticQuery,
  });
  const cream = modelPatch({
    semanticQuery:
      "cream understated Miami dinner outfit, elevated but less formal",
  });
  cream.filters.color = ["Cream"];
  const fourth = await createOpenAIInterpreter(mockClient(cream))({
    message: "actually make it cream instead",
    currentFilters: third.filters,
    previousSemanticQuery: third.semanticQuery,
  });
  assert.deepEqual(fourth.filters.color, ["Cream"]);
  assert.equal(fourth.filters.maxPrice, 200);
  assert.deepEqual(fourth.filters.occasion, ["Going Out"]);
  assert.match(fourth.semanticQuery, /less formal/);
  assert.doesNotMatch(fourth.semanticQuery, /black/);
});

test("looks expensive but not flashy keeps nuance semantic and does not invent a price floor", async () => {
  const patch = modelPatch({
    semanticQuery:
      "quiet luxury, elevated materials and understated details, not flashy",
  });
  const result = await createOpenAIInterpreter(mockClient(patch))({
    message: "looks expensive but not flashy",
  });
  assert.deepEqual(result.filters, {});
  assert.match(result.semanticQuery, /not flashy/);
});

test("explicit budget removal and category clearing survive the full-state response", async () => {
  const patch = modelPatch({
    clearFilters: ["maxPrice", "minPrice"],
    semanticQuery: "understated dinner outfit at any budget",
  });
  patch.filters.category = [];
  const result = await createOpenAIInterpreter(mockClient(patch))({
    message: "any budget and any category",
    currentFilters: {
      maxPrice: 200,
      minPrice: 30,
      category: ["Tops"],
      color: ["Black"],
    },
  });
  assert.equal(result.filters.maxPrice, undefined);
  assert.equal(result.filters.minPrice, undefined);
  assert.deepEqual(result.filters.category, []);
  assert.deepEqual(result.filters.color, ["Black"]);
});

test("refusal, incomplete output, invalid fields and SDK errors are not treated as valid intents", async () => {
  for (const output of [
    {
      status: "completed",
      output: [
        {
          type: "message",
          role: "assistant",
          content: [{ type: "refusal", refusal: "Cannot comply" }],
        },
      ],
    },
    { status: "incomplete", output: [] },
  ]) {
    const client = new OpenAI({
      apiKey: "test-key",
      maxRetries: 0,
      fetch: async () =>
        Response.json({
          id: "resp_mock",
          object: "response",
          created_at: 0,
          ...output,
        }),
    });
    await assert.rejects(
      createOpenAIInterpreter(client)({ message: "a dress" }),
    );
  }
  const invalidOutput = { ...modelPatch(), productIds: ["invented-product"] };
  await assert.rejects(
    createOpenAIInterpreter(mockClient(invalidOutput))({ message: "a dress" }),
  );
  const client = new OpenAI({
    apiKey: "test-key",
    maxRetries: 0,
    fetch: async () =>
      Response.json(
        { error: { message: "private provider detail", type: "server_error" } },
        { status: 500 },
      ),
  });
  await assert.rejects(createOpenAIInterpreter(client)({ message: "a dress" }));
});

test("HTTP endpoint validates input, handles CORS, and returns merged intent", async () => {
  const interpret = createOpenAIInterpreter(mockClient(modelPatch()));
  let calls = 0;
  const server = createSearchServer(async (request) => {
    calls++;
    return interpret(request);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/search/interpret`;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "less formal",
        currentFilters: { maxPrice: 180 },
      }),
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).filters.maxPrice, 180);
    assert.equal(calls, 1);
    assert.equal((await fetch(url, { method: "OPTIONS" })).status, 204);
    assert.equal((await fetch(url)).status, 405);
    for (const body of [
      "{bad",
      JSON.stringify({ message: " " }),
      JSON.stringify({ message: "a dress", apiKey: "do not accept" }),
      JSON.stringify({ message: "a dress", currentFilters: { maxPrice: -1 } }),
    ]) {
      assert.equal(
        (
          await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
          })
        ).status,
        400,
      );
    }
    assert.equal(
      (
        await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: "x".repeat(20_000) }),
        })
      ).status,
      413,
    );
    assert.equal(calls, 1);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("HTTP upstream failures return safe errors without leaking provider details", async () => {
  const server = createSearchServer(
    async (_request: InterpretSearchRequest) => {
      throw new Error("secret-provider-key-value");
    },
  );
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/search/interpret`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "a dress" }),
    });
    assert.equal(response.status, 503);
    assert.doesNotMatch(await response.text(), /secret-provider/);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
