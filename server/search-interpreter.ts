import type OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import {
  emptyExclusions,
  interpretSearchRequestSchema,
  shoppingIntentSchema,
} from "../src/types/search-intent";
import type {
  InterpretSearchRequest,
  ShoppingIntent,
} from "../src/types/search-intent";
import type { ProductSearchFilters } from "../src/types/models";
import { modelIntentSchema } from "./search-schema";
import { shoppingInterpreterInstructions } from "./search-prompt";
export type IntentInterpreter = (
  request: InterpretSearchRequest,
) => Promise<ShoppingIntent>;
export function createOpenAIInterpreter(
  client: Pick<OpenAI, "responses">,
  model = "gpt-6.1-terra",
): IntentInterpreter {
  return async (input) => {
    const request = interpretSearchRequestSchema.parse(input);
    const response = await client.responses.parse({
      model,
      store: false,
      reasoning: { effort: "low" },
      max_output_tokens: 2500,
      input: [
        { role: "system", content: shoppingInterpreterInstructions },
        { role: "user", content: JSON.stringify(request) },
      ],
      text: { format: zodTextFormat(modelIntentSchema, "shopping_intent") },
    });
    if (response.status !== "completed" || !response.output_parsed)
      throw new Error("No complete shopping intent");
    const patch = modelIntentSchema.parse(response.output_parsed);
    const filters: ProductSearchFilters = { ...request.currentFilters };
    for (const [key, value] of Object.entries(patch.filters)) {
      if (value !== null) Object.assign(filters, { [key]: value });
    }
    for (const key of patch.clearFilters) delete filters[key];
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    )
      throw new Error("Invalid price range");
    const exclusions = { ...(request.currentExclusions ?? emptyExclusions()) };
    for (const key of ["colors", "brands", "fits", "materials"] as const) {
      const values = patch.exclusions[key];
      if (values !== null) exclusions[key] = values;
    }
    return shoppingIntentSchema.parse({
      filters,
      exclusions,
      semanticQuery: patch.semanticQuery,
      userFacingResponse: patch.userFacingResponse,
    });
  };
}
