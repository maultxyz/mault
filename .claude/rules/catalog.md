---
paths:
  - "packages/server/src/lib/adapters/**"
  - "packages/server/src/lib/card-search/**"
  - "packages/server/src/lib/sync-job/**"
  - "packages/server/src/lib/tcgtracking/**"
  - "packages/server/src/lib/card-catalogs/**"
  - "packages/server/scripts/**"
  - "packages/**/*catalog*"
  - "packages/**/*cardmarket*"
  - "packages/**/*tcgplayer*"
  - "packages/**/*field*"
  - "packages/**/*stamp*"
  - "packages/**/*token-back*"
  - "packages/**/*other-side*"
  - "packages/**/*printed-language*"
  - "packages/**/*image-fallback*"
  - "packages/**/games/**"
  - ".github/workflows/card-catalog-sync.yml"
---

# Card catalog

## Game adapters and fields (multi-TCG)

- One adapter per game in `server/src/lib/adapters/<game>/`, registered in `card-search/resolve.ts` and `lib/sync-job/sources.ts`, plus a `Game` row. A new game also joins `CARD_RIGHTS_NOTICES` (web `CardRightsNotice`, shown on every public page with cards).
- Per-game quirks (names, set codes, linking keys, `rarePrintingSql` choices) live in each adapter: read it before changing a game, and put new game-specific behaviour there.
- Never hardcode source fields: read through the game's `fieldDefinitions` and `getByPath`/`getCardValue`.
- Field definitions come from shared `buildFieldDefinition`; `boolean` always gets `BOOLEAN_FIELD_OPTIONS`. `getCardValue` normalizes booleans to `"true"`/`"false"`/null and dates to `YYYY-MM-DD`.
- Built-in rule fields (`scanRuleFieldDefinitions`, price fields included) are never stored in a game's `fieldDefinitions`: the admin Games Default fields section (flag `deprecatedRuleFields`) stores only their deprecation in `games.deprecated_default_fields` (`storableDeprecatedDefaultFields`), sent as `Game.deprecatedDefaultFields` when non-empty and applied by rule editors through `withDeprecatedDefaultRuleFields`.
- Rules store field keys only; anything new that stores a field key goes in `lib/field-renames.ts`.
- Rules evaluate `toRuleCard(...)` with `withScanRuleFields`; never save a `$scan` card. Text comparisons are trimmed and lowercased.
- TCGTracking (`lib/tcgtracking/`, English only) wraps sources in `TCGTRACKING_GAMES`: linked cards get `tcgtrackingProductId`, missing cards become `tcgp-<productId>` fallbacks, covered fallbacks get `supersededByCardId`. Products a primary card already prices as a finish or stamp never become fallbacks.
- Several TCGplayer products can share one `scryfall_id` (regular, Foil Etched, Surge Foil, each double-sided token pairing). MTG keeps Scryfall's own `tcgplayer_id` over our link (`prefersPrimaryProductId`), stores separate foil products as `tcgtrackingFinishProducts`, and leaves a token with several possible backs unlinked.
- TCGplayer SKUs (`lib/tcgplayer-skus.ts`) match the copy's exact finish and stamp or stay blank: never fall back to another variant of the product.
- Pokémon (`fallbacksForEveryPrinting`) makes every TCGplayer card product TCGdex lacks its own card: whole unaligned groups (Prize Pack, Deck Exclusives, Classic, staff promos) and extra printings sharing a number in an aligned set (ball patterns, error prints), excluding `isNonCardProduct`. Pokémon has no regular-printing preference, so same-art printings are chosen by image distance, except for the Play! Pokémon stamp.
- Play! Pokémon stamp matching works like the printed language code: clients run shared `detectPlayPokemonStamp` (template search in fixed areas) inside `printingMarksPayload` and send it through `appendPrintingMarksFormFields`; text and image-upload routes detect it from their card image. The server swaps the leader for the closest same-name printing whose stored `play_pokemon_stamp` (adapter `playPokemonStampSql`: Prize Pack set or "Play! Pokemon" product names) agrees, and text ranking uses it after the language code.
- Double-faced cards need `SyncSourceCard.backImageUrl` (sync embeds `back_embedding`) and `PlayingCard.backImage`.
- TCGdex images fall back from `assets.tcgdex.net` (Canada) to `assets.eu-west.tcgdex.net` on any failed answer (404 included), timeout or network error (`IMAGE_FALLBACK_HOSTS`, `fallbackImageUrl`, used by the image proxy and sync image fetch); the hostname is undocumented upstream, found by probing.
- Pokémon stamps are TCGdex variants inside one card (`PlayingCard.stamps`); a copy's `collection_cards.stamp` is priced on TCGplayer only. Only 1st Edition is detected (`detectCardStampRgba`): below the art (Pokémon, higher on short-art cards like Gym Challenge 14), the text box's lower left (Trainers) and the top right (Energies). The Energy spot is only checked on cards without HP, since a Pokémon's HP and type symbol there score like the stamp. Scans are often framed loosely (the card at 92% of the image, off-center), so the card is first lined up by its yellow border (`yellowBorderFrame`) and searched narrowly there. Never widen the search instead: attack-cost symbols just below the stamp score up to 0.9. Judge changes on shifted, shrunk and blurred images, since clean ones hide this.
- Yu-Gi-Oh editions (flags `yugiohEditions` and `yugiohEditionDetection`, `detectsYugiohEditions`): 1st and Limited Edition are detected below the art or on the bottom edge (`yugioh-edition-templates.constant.ts`, English text). `isPrintedText` templates subtract each row's mean, or they match the frame's horizontal lines instead of the letters, and accept light text on dark cards. Their text matches nothing else, so they search widely at several scales. The flag gates `detectedStampOf`, not the detector. No printed edition never sets Unlimited.
- Magic promo pack and prerelease stamps are not detected: on Scryfall's images about half the stamped cards score like regular ones.
- Cards with several possible backs (flag `tokenBackChoices`, any game): an adapter lists them as `PlayingCard.tokenBacks` (name, marketplace product IDs, optional `image`), and everything after it (prompt, picture picker, review, prices, SKUs, listings) is game neutral; the API keeps the `tokenBacks` name for store apps. Clients pick a back only through `OtherSidePicker` (web dialog `OtherSideDialog`/`OtherSideField`, Expo `OtherSideSheet`), showing each back's art, name and number (`tokenBackLabelParts`), never a list or menu of names. Only Magic fills it today: token pairs, so MTG sync stores `tcgtrackingTokenPairings` on both sides' cards (`adapters/scryfall/token-pairings.ts`, English only, with the back's `backCardId` for its art), read as `PlayingCard.tokenBacks`. A copy's chosen other side is its `collection_cards.stamp`, priced and linked only through that pairing on TCGplayer and Cardmarket (a Cardmarket ID is kept only when both names agree). The server save flags a scanned token without one as `low_confidence_match`, auto-check never confirms it, and saving a back resolves the review.
- One Piece printed language code is detected structurally by shared `detectPrintedLanguageCode` and sent as `printedLanguageCode`; no template region (art misreads).

## Catalog sync

- Only sync calls upstream APIs, with `CARD_API_USER_AGENT` on every outgoing request. Everything else reads `card-search/stored-cards.ts`, and an unsynced card is "not found".
- Nightly card sync runs on a GitHub runner (`card-catalog-sync.yml`), invisible to the server except via the 60 s signature check.
- `cards.data` is the source's raw card (read through `normalizeStored`), one entry per artwork; every `cards.data` write also sets `collector_number`.
- Sync plans through `planCardSync` and writes through `buildCatalogCardRow`. `cards.source_data_hash` sends only changed cards, so a new stored column derived from `data` joins the hash. `hasPartialData` stubs never overwrite a stored row.
- Source fields that change daily (prices, price timestamps) are left out of the hash via the adapter's `volatileDataKeys`/`withoutVolatileData`, keeping ids; otherwise every sync rewrites the catalog and refills its match flags.
- MTG sync stamps `scryfall_land_cycle` (Scryfall `is:` land cycles, built-in list plus live searches) only on cards in a cycle: an empty key on every card would rewrite the whole MTG catalog. A failing cycle search fails the sync before writing, so tags never flicker.
- MTG sync stamps `scryfall_symbol_set` (from `/sets`: the ancestor set with the same icon) only on cards whose set prints another set's symbol (PLCI prints LCI's), so promos share their parent's `setSymbol` printing-mark group and marks can't pick a promo over the regular printing on noise. A failing set list fails the sync.
- MTG, Pokémon, Japanese Pokémon and Riftbound sync check every Cardmarket ID against Cardmarket's product list by name (`lib/cardmarket-links.ts`; `checksCardmarketProductNames`, `cardmarketGameIdForNameChecks`): Scryfall links planeswalkers to their emblem and TCGTracking shifts IDs by a row inside some sets. A mismatch takes the one unclaimed product with the card's name in the set's expansions, or none when the product is another card's; other differences (translations, typos, meld names) keep the ID. A failing product list fails the sync.
- Pruning runs only after a complete fetch: a source that skips cards on errors calls `markSyncFetchIncomplete`; prunes over `SYNC_PRUNE_MAX_SHARE_OF_STORED_CARDS` are refused.
- Catalog images are embedded portrait (`toPortraitCardImage` turns landscape 90° clockwise); a no-detection fallback crop is portrait too (`getDefaultCardDewarpContour`).
- Every embedding write stamps `CARD_EMBEDDING_VERSION`; bump it when normalization or embedding input changes. Swapping the embedding model is a breaking migration.
- Self-hosted installs import catalogs from the `card-catalogs` release (`card-catalog-sync.yml` publish job, `lib/card-catalogs/`, shared `card-catalogs.ts`) instead of syncing. Imports refuse a manifest with another `CARD_EMBEDDING_VERSION` or `PRINTING_MARK_VERSION`; a new `cards` column the import must copy, or any change to the file format, bumps `CARD_CATALOG_FORMAT_VERSION`. Match flags are never exported (the import sets `updated_at`, so they refill). JSON lines files are read with `readNewlineDelimitedLines`, never `node:readline`, which also splits at U+2028/U+2029 inside card text.
