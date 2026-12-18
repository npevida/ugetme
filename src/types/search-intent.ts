import { z } from "zod";

const values = z.array(z.string().trim().min(1).max(100)).max(32);
export const filterValues = {
  query: z.string().max(300),
  category: values,
  minPrice: z.number().finite().min(0).max(1_000_000),
  maxPrice: z.number().finite().min(0).max(1_000_000),
  size: values,
  color: values,
  brand: values,
  retailer: values,
  occasion: values,
  vibe: values,
  fit: values,
  length: values,
  neckline: values,
  sleeveLength: values,
  material: values,
  availability: values,
  sort: z.enum(["recommended", "price-low", "price-high"]),
};
export const productSearchFiltersSchema = z
  .object(filterValues)
  .partial()
  .strict();
export const exclusionValues = {
  colors: values,
  brands: values,
  fits: values,
  materials: values,
};
export const shoppingExclusionsSchema = z.object(exclusionValues).strict();
export const shoppingIntentSchema = z
  .object({
    filters: productSearchFiltersSchema,
    exclusions: shoppingExclusionsSchema,
    semanticQuery: z.string().trim().min(1).max(4000),
    userFacingResponse: z.string().trim().min(1).max(1200),
  })
  .strict();
export const interpretSearchRequestSchema = z
  .object({
    message: z.string().trim().min(1).max(2000),
    currentFilters: productSearchFiltersSchema.optional(),
    previousSemanticQuery: z.string().max(4000).optional(),
    // Additional context keeps negative preferences across follow-ups.
    currentExclusions: shoppingExclusionsSchema.optional(),
  })
  .strict();
export type ShoppingExclusions = z.infer<typeof shoppingExclusionsSchema>;
export type ShoppingIntent = z.infer<typeof shoppingIntentSchema>;
export type InterpretSearchRequest = z.infer<
  typeof interpretSearchRequestSchema
>;
export interface SearchConversationContext {
  semanticQuery?: string;
  exclusions?: ShoppingExclusions;
}
export const emptyExclusions = (): ShoppingExclusions => ({
  colors: [],
  brands: [],
  fits: [],
  materials: [],
});
