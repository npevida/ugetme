import OpenAI from "openai";
import { createSearchServer } from "./app";
import {
  createOpenAIInterpreter,
  type IntentInterpreter,
} from "./search-interpreter";
const apiKey = process.env.OPENAI_API_KEY?.trim();
const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw new Error("PORT must be between 1 and 65535.");
const interpret: IntentInterpreter = apiKey
  ? createOpenAIInterpreter(
      new OpenAI({ apiKey, timeout: 10_000, maxRetries: 0 }),
      process.env.OPENAI_MODEL || "gpt-6.1-terra",
    )
  : async () => {
      throw new Error("Search interpretation is not configured.");
    };
const server = createSearchServer(interpret);
server.listen(port, host, () => {
  console.log(`Search backend listening at http://${host}:${port}`);
  if (!apiKey)
    console.log(
      "No server API key configured; the app will use its local search fallback.",
    );
});
server.on("error", () => {
  console.error("Could not start the search backend. Check HOST and PORT.");
  process.exitCode = 1;
});
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => server.close());
