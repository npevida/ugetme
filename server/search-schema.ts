import { z } from "zod";
import { exclusionValues, filterValues } from "../src/types/search-intent";
function nullableFields<T extends Record<string, z.ZodType>>(shape: T) {
  return Object.fromEntries(
    Object.entries(shape).map(([key, value]) => [key, value.nullable()]),
  ) as { [K in keyof T]: z.ZodNullable<T[K]> };
}
// Strict Structured Outputs requires every property; null means no change.
// clearFilters distinguishes explicit removals from unchanged fields.
export const modelIntentSchema = z
  .object({
    filters: z.object(nullableFields(filterValues)).strict(),
    clearFilters: z.array(
      z.enum([
        "query",
        "category",
        "minPrice",
        "maxPrice",
        "size",
        "color",
        "brand",
        "retailer",
        "occasion",
        "vibe",
        "fit",
        "length",
        "neckline",
        "sleeveLength",
        "material",
        "availability",
        "sort",
      ]),
    ),
    exclusions: z.object(nullableFields(exclusionValues)).strict(),
    semanticQuery: z.string().trim().min(1).max(4000),
    userFacingResponse: z.string().trim().min(1).max(1200),
  })
  .strict();
export type ModelIntent = z.infer<typeof modelIntentSchema>;
