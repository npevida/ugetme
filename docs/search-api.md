# Search interpretation — Step 1

The existing Search screen now uses this flow:

Natural-language message → Node backend → OpenAI Responses API with Zod Structured Outputs → merged shopping intent → local catalog retrieval → existing result UI.

Only the server imports the official OpenAI SDK. The model never receives catalog product IDs or chooses products. There is no Supabase, vector search, retailer API, or client-side model call. Structured board product search remains local; the board assistant remains mocked.

## Run locally

Use Node 22+ and install dependencies from the repo root with `npm install`.

Create `server/.env` from `server/.env.example` and set the secret there:

```env
OPENAI_API_KEY=your-key
OPENAI_MODEL=gpt-6.1-terra
PORT=3001
HOST=127.0.0.1
```

The model is configurable. The default supports Responses and Structured Outputs; availability still depends on your API account. Never prefix the key with `EXPO_PUBLIC_`. Never put it in `app.json`, source code, request bodies, or Git. Root and nested `.env` files are ignored; only examples are tracked.

Create a root `.env` containing the public backend address:

```env
EXPO_PUBLIC_API_BASE_URL=http://localhost:3001
```

Start two terminals in the repo root:

```sh
# Terminal 1: backend (watch mode)
npm run dev:server
# Or, without watching:
npm run server
```

```sh
# Terminal 2: Expo
npx expo start --go --clear
```

For a physical iPhone/Android device on the same Wi-Fi, change `HOST=0.0.0.0` in `server/.env` and use your computer's LAN IP in the root `.env`, for example `EXPO_PUBLIC_API_BASE_URL=http://192.168.1.20:3001`. A phone's `localhost` points to the phone. Android Emulator typically uses `http://10.0.2.2:3001`; iOS Simulator/browser can use localhost. Restart the backend after server environment changes and reload Expo after changing the public URL. Metro's tunnel does not tunnel this separate API.

This server is for local development. Authentication, rate limits, and restricted origins belong in the deployment step before exposing a paid endpoint publicly.

## Endpoint

```sh
curl http://localhost:3001/api/search/interpret \
  -H 'Content-Type: application/json' \
  -d '{"message":"Miami dinner under $180, nothing bodycon","currentFilters":{},"previousSemanticQuery":""}'
```

Response shape (model wording may vary):

```json
{
  "filters": { "maxPrice": 180, "occasion": ["Going Out"] },
  "exclusions": {
    "colors": [],
    "brands": [],
    "fits": ["Bodycon"],
    "materials": []
  },
  "semanticQuery": "understated warm-weather Miami dinner outfit without bodycon styling",
  "userFacingResponse": "Let’s keep the dinner look understated and under $180, without bodycon fits."
}
```

For follow-ups, send the previous response's `filters` as `currentFilters` and `semanticQuery` as `previousSemanticQuery`. The additional optional `currentExclusions` field carries previous negative preferences, so "nothing gold" survives later refinements. The client does this automatically.

The internal model schema uses nullable patch fields: null means unchanged, non-null values replace that field, [] clears arrays, and `clearFilters` explicitly removes scalar constraints. The server merges this patch and returns the **complete resulting filter state**. Thus "less formal" preserves maxPrice and occasion, "make it cream instead" replaces Black, and "any budget" removes an existing budget. Internal patch fields are not exposed by the API. Current structured state is authoritative over old semantic wording.

`semanticQuery` retains normalized style nuance but does not perform retrieval/ranking in this step. A nuanced prompt with no hard constraints can still return a broad local result set. Negative colors/brands/fits/materials are applied by the local catalog. Gold exclusions also exclude gold-plated material; Bodycon does not exclude every Fitted garment.

Requests accept at most 16 KB, message length 2,000 characters, and validated filters. Invalid input returns 400/413/415; unsupported methods return 405. Refusals, incomplete model output, invalid output, missing credentials, timeouts, and provider errors return a generic 503 without provider details. Browser previews have development CORS support. Responses are not cached.

## Fallback behavior

Without `EXPO_PUBLIC_API_BASE_URL`, no backend call occurs. Configured requests abort after 12 seconds and also fall back locally for network/HTTP/JSON/schema failures. The SDK uses a 10-second server timeout and no automatic retries.

`extractFilters()` remains exported from `services/catalog.ts`; its implementation lives in `services/local-search.ts` to avoid a circular import. Regex behavior remains deterministic, with basic additional color/exclusion handling. Local fallback retains prior filters and conversation context, but does not provide model-quality semantic interpretation. The Search screen reports local vs AI interpretation in its existing subtitle.

## Tests and validation

```sh
npm run typecheck
npm run lint
npm run test:search
npm run test:boards
```

The search suite uses mocked SDK transport and HTTP/client dependencies. No test calls OpenAI or needs a real key. Coverage includes the required fashion examples, prior-budget retention, explicit color changes/removal, exclusions, missing URL, network/HTTP/JSON/schema/timeout failures, route validation, safe upstream errors, local retrieval, and client-source secret isolation. Existing catalog/board tests remain.

## Files

Created:

- `.env.example`, `server/.env.example`
- `server/index.ts`, `server/app.ts`, `server/search-schema.ts`, `server/search-prompt.ts`, `server/search-interpreter.ts`
- `src/types/search-intent.ts`, `src/services/ai-search.ts`, `src/services/local-search.ts`
- `tests/ai-search.test.ts`, `tests/search-server.test.ts`, `docs/search-api.md`

Modified:

- `.gitignore`, `package.json`, `package-lock.json`, `README.md`
- `src/services/catalog.ts`, `src/types/models.ts`, `src/features/search/SearchScreen.tsx`
- `tests/catalog.test.ts` (keeps existing tests offline when a developer has exported a backend URL)

## What remains mocked

Products, inventory, product images/prices, board recommendations, board AI, and board publishing remain samples/local. Search intent becomes live only after configuring the backend with an API key and the Expo API URL. No live paid call was made while implementing or testing this feature.

References: [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [model capabilities](https://developers.openai.com/api/docs/models/gpt-6.1-terra), [Expo environment variables](https://docs.expo.dev/guides/environment-variables/).
