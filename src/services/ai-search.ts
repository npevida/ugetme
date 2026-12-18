import { shoppingIntentSchema } from "@/types/search-intent";
import type {
  InterpretSearchRequest,
  ShoppingIntent,
} from "@/types/search-intent";
import { localSearchIntent } from "./local-search";
export interface SearchInterpretation extends ShoppingIntent {
  source: "server" | "local";
}
export interface IntentClientOptions {
  baseUrl?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}
export function createSearchIntentClient(options: IntentClientOptions = {}) {
  return async (
    request: InterpretSearchRequest,
  ): Promise<SearchInterpretation> => {
    const baseUrl = options.baseUrl?.trim();
    if (!baseUrl) return { ...localSearchIntent(request), source: "local" };
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? 12_000,
    );
    try {
      const url = new URL(
        `${baseUrl.replace(/\/+$/, "")}/api/search/interpret`,
      );
      if (!["http:", "https:"].includes(url.protocol))
        throw new Error("Invalid API URL");
      const response = await (options.fetch ?? fetch)(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Intent service unavailable");
      // The server returns the full merged state. Omitted fields were cleared.
      const intent = shoppingIntentSchema.parse(await response.json());
      return { ...intent, source: "server" };
    } catch {
      return { ...localSearchIntent(request), source: "local" };
    } finally {
      clearTimeout(timer);
    }
  };
}
export function interpretSearchIntent(
  request: InterpretSearchRequest,
): Promise<SearchInterpretation> {
  // Expo inlines this public URL; the SDK and credentials exist only in server/.
  return createSearchIntentClient({
    baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
  })(request);
}
