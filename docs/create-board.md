# Create Board — Phase 1

## What works locally

Open Boards → Create a board. Start with a vibe, a product from Search/Saved/existing boards, uploaded inspiration (up to eight images per import), or a blank canvas. Vibe interpretation suggests an editable title and optional products. Nothing from a suggestion list is added until selected.

The editor supports title/description editing, product search and all existing structured filters, Saved, inspiration imports, explicit removal confirmation, Ask AI, Fill This Board, five automatic layouts, preview, Save privately, and publishing. The assistant offers Add/Replace/Ignore and explicit style-direction/removal actions. It never changes a board by itself. Duplicate products are prevented.

Publishing requires title, description, a cover from the board, at least one tag, and public visibility. It reports linked-product and inspiration counts and warns about invalid retailer URLs. Show on profile is respected; Allow remix is stored for the future. Published boards appear in this device's Discover feed and, when enabled, Profile. Publishing does not upload anything or expose it to other users.

Existing v1 libraries migrate product items to the discriminated union when loaded. Saves are serialized and awaited before navigation; errors remain visible and can be retried. Editor changes require Save privately, or continuing to Publish (which saves a private draft). Preview alone does not save. Leaving the editor without saving discards its unsaved edits.

## Data and service boundaries

- `types/board.ts`: `Board`, `ProductBoardItem`, `InspirationItem`, `BoardAction`, layout presets, timestamps, visibility/status, and optional `sourceBoardId`.
- `boardService.ts`: draft creation, old-library normalization, pure action application, cover/URL validation, publish requirements.
- `boardAssistantService.ts`: replaceable `interpretVibe`, `interpretInspiration`, `suggestForVibe`, and `respond({ board, message })`. All are deterministic mocks, with no AI calls. Image interpretation returns fixed sample metadata; it does not inspect the image.
- `boardRecommendationService.ts`: `getBoardCompletionSuggestions(board)` returns 2–4 complementary catalog candidates per missing category, ranked by vibe. Accepting them remains a user action.
- `services/catalog.ts`: `searchProducts(filters): Promise<Product[]>` for structured search. The existing conversational `(query, previousFilters)` overload remains compatible with Search. Catalog access stays behind `CatalogRepository`.
- `services/storage.ts`: `LibraryRepository.load/save` is the replacement boundary for authenticated cloud board persistence.
- `inspirationService.ts`: `pickImages()` returns inspiration records. Native imports copy into document storage using Expo FileSystem; browser imports persist data URIs and reject images over approximately 2 MB. Browser storage quotas can still limit total images; save failures surface in the UI. Photos are never uploaded. Unreferenced local image cleanup is deferred.

All 28 catalog products, prices, inventory, and merchandising metadata are samples. Images are development/editorial references, not exact listings. Brand homepage URLs remain distinct from optional future `productUrl` / `affiliateUrl`. Uploads never receive commerce metadata. Real product ingestion must provide verified imagery, purchase URLs, and inventory.

## Files added for this feature

- `src/app/create-board.tsx`, `src/app/publish-board.tsx` — route wrappers.
- `src/features/boards/CreateBoardScreen.tsx`, `BoardEditorScreen.tsx`, `PublishBoardScreen.tsx`.
- `src/features/boards/components/BoardCanvas.tsx`, `BoardSheet.tsx`, `BoardSuggestionCard.tsx`, `BoardProductPicker.tsx`, `BoardAssistant.tsx`, `BoardItemCard.tsx`, `LayoutPicker.tsx`, `BoardPreview.tsx`.
- `src/features/boards/services/boardService.ts`, `boardAssistantService.ts`, `boardRecommendationService.ts`, `inspirationService.ts`, `inspiration-files.ts`, `inspiration-files.native.ts`.
- `src/features/boards/types/board.ts`.
- `tests/boards.test.ts`, `docs/create-board.md`.

## Existing files changed

- `src/app/_layout.tsx`, `board-editor.tsx`, `add-to-board.tsx`, `board/[id].tsx`, `curator/[id].tsx` — navigation, editor replacement, mixed-item handling.
- `src/features/boards/BoardsScreen.tsx`, `src/features/discover/DiscoverScreen.tsx`, `src/features/profile/ProfileScreen.tsx` — creation entry point and local publication surfaces.
- `src/components/boards/BoardCard.tsx`, `src/components/filters/FilterForm.tsx` — shared layouts/covers and expanded catalog filters.
- `src/types/models.ts`, `src/data/catalog.ts`, `src/services/catalog.ts`, `src/services/storage.ts`, `src/store/library.tsx` — data model, catalog/search, migration and awaited persistence.
- `package.json`, `package-lock.json` — SDK-compatible `expo-file-system` dependency and `test:boards` command.
- `tests/catalog.test.ts` — expected results updated for the expanded sample catalog.
- `README.md` — feature and verification instructions.

## Verification

```sh
npm run typecheck
npm run lint
npm run test:search
npm run test:boards
CI=1 npx expo export --platform ios --platform android --platform web --output-dir /tmp/you-get-me-boards-export
```

Nine board tests cover migration, serialization, structured search, the Italy vibe prompt, budget suggestions, gold exclusions, explicit replacement, category completion, and publish requirements. Six existing catalog tests cover conversational refinement and structured filtering.

A 390×844 Chromium walkthrough exercised the Italy prompt → suggestions → editor → budget bag → Fill This Board → all layouts → private save → publish preview → publish → persisted reload. A second walkthrough exercised inspiration import/reload, Saved selection, cancel/confirm removal, an existing-board anchor, blank creation, and keyword product search.

Native bundles compile, but physical iOS/Android interactions still need a device check, particularly multi-image selection, document-file persistence after app restart, keyboard avoidance, and bottom-sheet safe areas. Styling follows the app's existing cream/olive/serif tokens; exact Figma parity is unverified without an accessible design export.

## Recommended next step

Run the complete flow on iPhone and Android, then add authenticated cloud board/image storage with ownership policies and versioned saves. Replace mock assistant and search implementations through their service interfaces with server endpoints; validate real product URLs/images before enabling public, cross-user publishing. Keep model credentials on the server.
