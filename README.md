# You Get Me

Native iOS/Android fashion discovery frontend, built with Expo SDK 58, React Native, TypeScript strict mode, and Expo Router.

## Run on an iPhone

1. Install Expo Go from the App Store. This project needs an Expo Go version supporting SDK 58.
2. Sign in to Expo Go with your Expo account, and run `npx expo login` on the computer using the same account (required for physical iOS devices).
3. Connect the iPhone and computer to the same Wi-Fi network.
4. In this directory run:

   ```sh
   npm install
   npx expo start --go
   ```

5. Scan the terminal QR code using the iPhone Camera and open it in Expo Go. Allow local network access if iOS asks.
6. If Wi-Fi blocks the connection, stop Metro and run `npx expo start --go --tunnel` (Expo may ask to install its tunnel helper).

Android: scan the QR in Expo Go. The image picker and AsyncStorage are included in Expo Go. Custom picker permission strings in app.json apply when making a development/production build; Expo Go uses its own permissions. No local native projects are needed.

If the App Store Expo Go does not support SDK 58, use an EAS development build compatible with this project rather than changing SDK dependencies individually. Development builds and signing are not configured in this phase.

## Validation

```sh
npx tsc --noEmit
npx expo lint
npx --yes tsx --test tests/catalog.test.ts
npx expo export --platform ios --platform android --output-dir /tmp/you-get-me-export
```

The tests cover conversational extraction, budget refinement, composable manual filters, every fashion attribute, alternatives within groups, and sorting without mutating source data.

## Phase 1 features

- Five tabs: Discover, Search, Boards, Saved, Profile.
- Editorial collage boards, category browsing, independent curator profiles and storefronts.
- Board and product stack routes, image carousel, size/color selection, related pieces, brand homepage links.
- Create/rename boards, add/remove pieces, save/unsave pieces and boards, follow/unfollow curators.
- Device persistence for boards, saves, and follows; catalog loading, retry, empty, and image-error states.
- Conversational mock search with follow-up filters and horizontal product results.
- Modal filters: category, price, size, color, brand, retailer, occasion, vibe, fit, length, neckline, sleeve length, material, availability, and sorting.
- Sample taste profile and explicitly labeled settings placeholders.
- Changing room: system image picker, full-body photo preview, sample product selection, and a labeled side-by-side mock result. No generated garment image. Photos remain in the current device session and are never uploaded.

## Architecture

`src/app` contains Expo Router routes only. Feature screens live in `src/features`; shared UI lives in `src/components`. `src/constants/design.ts` defines visual tokens. `src/types/models.ts` holds domain types including the shared `ProductSearchFilters` contract.

- `src/services/catalog.ts`: typed catalog repository, filtering, local query extraction, and `searchProducts()`. Replace the repository and search service implementations with Supabase and a server endpoint while preserving contracts. Catalog state is shared through `src/store/catalog.tsx`.
- `src/services/storage.ts`: local library repository. State and mutations live in `src/store/library.tsx`. Searches and manual filters are session-only.
- `src/services/changing-room.ts`: all image selection and mock try-on handling; future upload/try-on APIs belong here.
- `src/data/catalog.ts`: sample products, boards, curators, user, and taste dimensions.

No API keys or secret credentials are present. Production AI calls must stay on a server.

## Design and mock boundaries

The Figma Make URL was queried. The connector exposed file resource links but could not read their contents in this environment, and its screenshot tool does not support Make files. This implementation follows the supplied cream/serif/olive/editorial brief; exact Figma visual parity is unverified. Native adaptations include a five-item tab bar, stacked detail routes, touch-friendly controls, horizontal categories/results, and a scrollable filter modal.

Images are remote Unsplash editorial references with a visible fallback if loading fails. They are not exact retailer product photographs. Products, prices, inventory, curator counts, and taste scores are samples. Retailer CTAs open actual brand homepages, not product purchase pages. There is no auth, payment, retailer feed, production AI, or real try-on.

## Next phase

Compare the app on a real iPhone and Android device against an accessible Figma design export. Then add Supabase auth, schema, row-level access policies, and cloud library persistence. Follow with a server-side search endpoint using the existing filter contract and product ingestion from authorized retailer sources.

# ugetme

## Create Board

Boards → Create a board now supports vibe prompts, anchor products, uploaded inspiration, and blank boards. The editor offers optional mock assistant suggestions, Fill This Board, five automatic layouts, private saves, and local publish/preview. Product and inspiration items use separate types. No AI endpoint or online publishing is connected.

Run `npm run test:boards` for board/service coverage. See [Create Board implementation notes](docs/create-board.md) for the complete file inventory, service interfaces, storage behavior, validation, and device QA checklist.

## Server-side search interpretation

Search can interpret messages through the OpenAI Responses API, then retrieve products from the existing local catalog. The screen and board search remain intact. Without a backend URL, or if the backend fails, conversational search uses the local regex interpreter.

Set `OPENAI_API_KEY` in `server/.env` and `EXPO_PUBLIC_API_BASE_URL` in the root `.env`. Start the backend with `npm run dev:server` and Expo with `npx expo start --go`. A physical phone needs your computer's LAN IP instead of localhost. See [search API setup](docs/search-api.md) for environment examples, curl usage, conversation semantics, file inventory, and validation.
