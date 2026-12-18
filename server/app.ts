import { createServer, type IncomingMessage } from "node:http";
import { interpretSearchRequestSchema } from "../src/types/search-intent";
import type { IntentInterpreter } from "./search-interpreter";
class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  return new Promise((resolve, reject) => {
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 16_384) {
        reject(new HttpError(413, "Request body is too large."));
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (size > 16_384) return;
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new HttpError(400, "Expected a JSON request body."));
      }
    });
    request.on("aborted", () =>
      reject(new HttpError(400, "Request interrupted.")),
    );
    request.on("error", reject);
  });
}
export function createSearchServer(interpret: IntentInterpreter) {
  const server = createServer(async (request, response) => {
    // Local development API: browser previews use CORS; native requests need none.
    response.setHeader("Access-Control-Allow-Origin", "*");
    response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.setHeader("Cache-Control", "no-store");
    const send = (status: number, body: unknown) => {
      response.statusCode = status;
      response.end(JSON.stringify(body));
    };
    if (request.url !== "/api/search/interpret") {
      send(404, { error: "Not found." });
      return;
    }
    if (request.method === "OPTIONS") {
      response.writeHead(204);
      response.end();
      return;
    }
    if (request.method !== "POST") {
      response.setHeader("Allow", "POST, OPTIONS");
      send(405, { error: "Use POST." });
      return;
    }
    try {
      if (
        !/^application\/json(?:;|$)/i.test(
          request.headers["content-type"] ?? "",
        )
      )
        throw new HttpError(415, "Use application/json.");
      const parsed = interpretSearchRequestSchema.safeParse(
        await readJson(request),
      );
      if (!parsed.success)
        throw new HttpError(400, "Invalid search interpretation request.");
      const intent = await interpret(parsed.data);
      send(200, intent);
    } catch (error) {
      // Never relay upstream errors, request data, or credentials to the client.
      if (!response.writableEnded && !response.destroyed)
        send(error instanceof HttpError ? error.status : 503, {
          error:
            error instanceof HttpError
              ? error.message
              : "Search interpretation is unavailable. Local search is still available.",
        });
    }
  });
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  return server;
}
