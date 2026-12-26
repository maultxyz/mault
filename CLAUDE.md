# CLAUDE.md

Conventions and non-obvious invariants only. Feature details belong in the code. Each rule lives once, in the section it belongs to; keep additions to one line where possible.

Order: Commands, Every change, Code style, Accessibility, Architecture, Server, Cards and prices, Scanning, Hardware, Features, Clients, Deploys.

## Commands

```bash
pnpm install
pnpm dev                                       # Vite :5173 + Hono :3001 (+ api-docs :5174)
pnpm build                                     # tsup (server), tsc -b + vite build (web)
pnpm --filter @magic-vault/web lint            # only package with a lint script
pnpm --filter @magic-vault/server test         # node:test via tsx, tests/*.test.ts
pnpm --filter @magic-vault/web test            # Vitest + jsdom + Testing Library
pnpm --filter @magic-vault/shortener test      # node:test via tsx
pnpm --filter @magic-vault/chrome-extension build # MV3 extension -> packages/chrome-extension/dist (load unpacked)
pnpm --filter @magic-vault/chrome-extension test  # node:test via tsx
pnpm --filter @maultxyz/mault test             # self-hosting CLI (packages/cli), node:test via tsx
pnpm --filter @magic-vault/server catalogs:import -- --games=mtg # install published card catalogs into DATABASE_URL
python3 -m unittest scripts.pi.controller.test_controller scripts.pi.controller.test_detection_hardware # GPIO controller, mocked hardware
python3 -m unittest discover -s scripts/pi/tests -p 'test_*.py' # Pi camera, installer, updater, mocked system commands
pnpm --filter @magic-vault/server db:generate  # migration from schema.ts changes (db:migrate, db:push for local iteration)
pnpm --filter @magic-vault/api-docs openapi    # regenerate packages/api-docs/public/openapi.json
pnpm --filter @magic-vault/web model           # STEP -> public/models/card-sorter.glb
pnpm --filter @magic-vault/web instruction-images # resize public/instructions photos + build-step-images.ts
pnpm --filter @magic-vault/mobile start        # Expo dev server (see packages/mobile/README.md)
pnpm --filter @magic-vault/desktop start       # Electron shell against MAULT_URL
pnpm --filter @magic-vault/tutorials tutorial <name> # captioned tutorial video (see the `tutorial` skill)
pnpm --filter @magic-vault/tutorials store-images # App Store, Google Play and Chrome Web Store images (see the `tutorial` skill)
```

Build Check (`build-check.yml`, Node 26, Python 3.13) runs the suites above only for packages a pull request changes, plus packages importing them (everything imports `shared`, desktop imports `server`); workspace config changes and manual runs run everything, so a new cross-package import or a test reading files outside its package needs its path in the `changes` job. It doesn't validate physical USB/GPIO motion or cameras. Type-check via the `web` build (`tsc -b`) and editor diagnostics. See `CONTRIBUTING.md` (migrations, shared scanning checklist) and `README.md` (env, Neon, self-hosting).

## Every change: keep all surfaces in sync

The four surfaces:

- **Desktop:** the web app at `md` and up, also loaded unchanged by the Electron shell (`packages/desktop`).
- **Mobile web:** the same web app below `md` (`useIsMobile`, `max-md:`, `Mobile*` components). It mirrors the Expo app's layout and flow, built from the web's desktop components: anything added to the Expo app lands here in the same task, and it shows nothing the app lacks (web-only features stay at `md`+).
- **Mobile app:** the Expo app in `packages/mobile`, a separate React Native codebase.
- **Headless Pi host (`piHost`):** the API owns camera and sorter and keeps scanning with browsers closed. It uses the web UI, but include it in every feature assessment.

For every change (feature, fix, copy, setting, API):

1. Work out how it affects each surface, including the mobile app when the request names only one.
2. Make it on every surface it applies to in the same task, or say which was left out and why. The phone surfaces stay up to date with desktop web: when a merge or earlier change brought a web change without its mobile web and Expo counterpart, add it in the same task.
3. Put logic both apps need in `shared`.
4. Add every new string to all locales with identical keys: web `locales/{en,de,fr}/*.json`, mobile `locales/{en,de,fr}.json`.
5. Keep server and API changes compatible with mobile app versions already in the stores: missing new request fields keep old behavior; old endpoints stay.
6. Meet WCAG 2.2 AA on every surface (see Accessibility).
7. Put new user-facing features behind a feature flag (see Feature flags) and say which flag.
8. Keep the public `/features` guides in step with the app. A notable new feature gets a guide: a `FEATURE_GUIDE_GROUPS` entry (`planFeature`/`planLimit` when plan-locked) and `features:guides.<key>` in every locale, added when its flag goes on for everyone. A change to an existing feature's behaviour, labels, steps, limits or plan updates its guide in the same task.
9. End with a per-surface summary: changed, unaffected, or not done, plus whether `/features` was updated.

## Code style

- YAGNI, DRY after the second duplication, fail fast, simple first, delete aggressively.
- Verbose, self-documenting names (`waitUntilScanIsSaved: true`, not `wait: true`).
- No code comments in app code (firmware sketches keep theirs); record non-obvious things here instead. No `eslint-disable`.
- Types, interfaces and constants never live in component, hook or route files: `lib/interfaces/*` and `lib/constants/*`, shared ones in `shared`.
- Never use em dashes anywhere (code, copy in every locale, commits, chat).

## Accessibility (WCAG 2.2 AA, required)

- **Lint:** web runs `eslint-plugin-jsx-a11y` (strict); fix findings, never disable rules. `autoFocus` only for a dialog/popover's first field, single-form auth pages and global search.
- **Names:** every control has an accessible name. Icon-only `Button`s (including `TooltipTrigger` renders) take `aria-label`; `SelectTrigger`, `Switch`, `Checkbox`, `Slider` and inputs get a `Label`/`FieldLabel` or `aria-label`. Generic names live in web `common:a11y.*`. Mobile `Pressable`s set `accessibilityRole`, `accessibilityLabel`, `accessibilityState`.
- **Elements:** native elements (`button`, `a`, `Link`) for anything clickable; a mouse-only wrapper around a keyboard-operable control is `role="presentation"`. Never nest interactive elements: put a `Link` in `Button`'s `render`.
- **Page structure:** every routed page has exactly one `h1` (`RouteAnnouncer` reads `#main-content h1`). Layouts render `SkipLink` and `<main id={MAIN_CONTENT_ID} tabIndex={-1}>`; never nest another `main`. Mobile headings use `accessibilityRole="header"`.
- **Announcements:** status changes without focus moving use `role="status"` or toasts; errors `role="alert"`. Mobile: `accessibilityLiveRegion`/`announceForAccessibility`.
- **Color:** never convey state by color alone. Contrast is 4.5:1 for text and 3:1 for meaningful icons/borders in both themes. Status text uses `*-foreground` shades (web `text-success-foreground`, mobile `colors.successForeground`), never bare `success`/`warning` fills.
- **Images:** informative images get `alt` (cards: the card name), decorative ones `alt=""`/`aria-hidden`; mobile `accessibilityLabel` or `accessible={false}`. Charts and canvases have a text alternative.
- **Input:** drag and drop, hover-only and gesture-only actions need a keyboard or single-tap alternative. Auto-close timers must be pausable or extendable.
- **Motion and zoom:** respect reduced motion (`motion-reduce:` on custom animations); never block zoom or font scaling (`allowFontScaling={false}`/`maxFontSizeMultiplier` are banned on mobile).

## Architecture

pnpm + Turborepo, one root `.env`:

- `shared`: types, constants, zod schemas, rule engine, vision, serial protocol; no build.
- `server`: Hono 4, Drizzle, Postgres.
- `web`: React 19 SPA. The Vite proxy strips `/api`, so server routes have no `/api` prefix.
- `mobile` (Expo), `desktop` (Electron shell), `bot` (Discord), `api-docs` (Scalar), `shortener` (optional, :3003), `chrome-extension` (Mault Pricing Tool), `cli` (`@maultxyz/mault` on npm: the `npx` self-hosting wizard over the published images; English only, imports `shared` by relative path).
- `tutorials`: Playwright + Remotion, English only, never deployed.

## Server

### Auth and roles

- `AUTH_PROVIDER` is `neon` (default) or `local` (`auth/index.ts`); route code never branches on it.
- Hosted-only features (billing, pricing, linked Pis, match validation, stats-sync receiver vs pusher) check `MAULT_HOSTING` (`hosted`/`self`, server `isHostedInstance()`, web `IS_HOSTED_INSTANCE`, Expo `IS_HOSTED_INSTANCE`), never `AUTH_PROVIDER`: self-hosters can run Neon. Unset falls back to `self` for `local`, `hosted` for `neon` (shared `resolveMaultHosting`). Bearer tokens, never cookies. The active org lives in localStorage for both providers.
- Org routes: `requireAuth` -> `requireOrg` (`X-Org-Id` adds `org_id` to claims) -> `requireRole`/`requireOrgRole`. SSE (`routes/stream.ts`) rebuilds the same claims; without `org_id` every `orgRls` table reads empty.
- Staff routes: `requireRole(...PLATFORM_STAFF_ROLES)`; card sync, card database tools, plans and developer stay `requireRole("admin")`. Web gates with `useRole().isStaff`, `AdminGuard`, `adminOnly`.
- `ORG_SETTINGS_MANAGER_ONLY_KEYS` are owner/admin only: `PUT /org-settings` refuses a member only when one actually changes (clients resend whole drafts).
- Role/membership lookups are cached 10 s, then served stale up to one more TTL while refreshing: a revocation can last 20 s. Null results are never cached.
- A 401 retries once with a fresh token: web `fetchWithAuthRetry` (all `api*` helpers), Expo `apiRequest`. Raw `fetch` with `getAuthHeaders` doesn't retry.
- A 403 signs the web client out, so owner/admin checks on member-reachable pages are inline.
- Impersonation tokens carry the `impersonation_audit` guid as `jti`. Routes that create credentials or lasting access, change members or billing, or delete org data use `rejectAccountChangesWhileImpersonating`; scanning and hardware use `rejectWhileImpersonating`.
- Own-auth (`local`): `getOwnAuth()` stays lazy (`createOwnAuth()` throws in production without `OWN_AUTH_TOKEN_PEPPER`). `LocalEmailProvider.send()` never throws; invite links are captured via `inviteCaptureStorage`. The first account on a fresh instance becomes platform admin. Password-reset responses stay generic.
- Neon on web: calls go through nginx's same-origin `/neon-auth/` proxy (Safari blocks Neon's third-party cookies); the proxy strips `X-Forwarded-*`/`Forwarded` (Neon returns `INVALID_HOSTNAME`). `link-social` fails here (`state_mismatch`): providers are added only by signing in under the same email.

### Database access and RLS

- User-scoped access goes through `authQuery(jwtClaims, tx => ...)`, which switches to role `authenticated` (the app role has BYPASSRLS). Plain `db` is only for intentional bypass (sync, webhooks, bootstrap, stats), so org filters stay in every query.
- New user/org tables use `.enableRLS()` + `crudPolicy` and need grants in `db/bootstrap-local.sql`.
- Hosted must run `auth.user_id()` in the same statement before `set_config('request.jwt.claims', ...)`: `pg_session_jwt` loading inside the membership check wipes the claims.
- Under RLS only leakproof operators become index conditions: compare a `timestamp` column to a `timestamp`, never a `date`. Reads of `collection_cards` by collection also state `cc.org_id` as a literal; the `collection_cards_collection_org_dependency` statistic (created in a migration, not in `schema.ts`) keeps the policy's `org_id` clause from collapsing row estimates.
- Never spread a request body into `.set()`/`.values()`: list fields explicitly (`pickCalibrationValues`).
- `runConfiguredTransaction` sends BEGIN and the claims with the transaction's first statement (`db/transaction-start.ts`), and a transaction that never sends one skips BEGIN and COMMIT; Drizzle must only reach the connection through that client.
- Hot GET reads use `authReadQuery` (`BEGIN READ ONLY`, answers before a background COMMIT); one that writes fails with 25006 and reruns through `authQuery` with a warning, so fix the route rather than relying on it.
- Stream events and other effects of a transaction's writes go through `afterTransactionCommit(tx, ...)`, never `emitToOrg` mid-transaction.
- A request holds at most one pooled connection: run cached aggregates before or after its transaction, never in parallel. Single statements issued while a transaction may be open use `singleStatementDb`, never `db`.
- Neon scales to zero after ~5 idle minutes, so nothing may poll the DB on a timer. `/public/health` only runs `select 1` while the pool already holds connections; uptime monitors use `/public/version` and monitored endpoints never touch the database.

### Route handlers, logs and errors

- No try/catch in route handlers: `app.onError` returns the JSON 500 (`/v1` has its own). Catch only to map a specific error.
- Logs and error reports never carry query strings or SQL parameters (tokens travel in `?token=` and share links): see `lib/error-redaction.ts`; reports send `path`, not `url`.

### Soft deletes

- Hard-deleted only: `collection_cards`, `foil_lighting_calibration_cards`, unmatched scan photos, `cards`, `webhook_endpoints`, expired Pi pairings and setup codes, whole-org purges, closed trade offers and reservations, handled `marketplace_stock_removals`, `blocked_guests` (unblock), `org_custom_domains` (removed from Cloudflare first), `manapool_connections` (unlink), `push_devices` (unregister, Expo `DeviceNotRegistered`, account deletion), `bulk_jobs` and `bulk_job_notices`, `looking_for_cards`. Everything else sets `is_deleted`.
- Every read, count, limit check and lookup filters `is_deleted = false` (including `with:` blocks and raw SQL). Uniqueness uses partial indexes on live rows; upserts set `isDeleted: false`.
- A new soft-deletable table needs the column, filtered reads, `DELETED_ITEM_TYPES` and `routes/admin/deleted-items-sources.ts`. An org-owned one also needs `deleted_at` with the `stamp_soft_delete_time` trigger (deletes rarely touch `updated_at`) and an entry in `lib/deleted-items-purge.ts` (`deleted-items-purge.test.ts` checks).
- Org-owned soft-deleted rows are hard-deleted `DELETED_ITEM_RETENTION_DAYS` after `deleted_at` by `scripts/purge-deleted-items.ts` (hosted: daily `deleted-items-purge.yml`, self-hosted by hand; `--dry-run` only counts). Platform tables (games, announcements, feature highlights) are never purged, and intake lots or storage locations that cards still reference are kept.
- Staff restore deleted items per organization: the web admin Organizations page (path `users`) lists organizations with a Users drawer (impersonation) and a Deleted items drawer (`GET /admin/deleted?orgId=`, `platform` for items with no organization); without `orgId` the endpoint still lists everything for the Expo Deleted items screen. With flag `mobileStaffTools` Expo's Users page has the same Organizations tab, without impersonation.
### Auditing

- All auditing lives in the one `audit_log` table (entity type and id, action, actor, before/after); never add a per-feature audit or history table.
- Mutating routes open their transaction with `auditedQuery(c, (tx, audit) => ...)` (`businessQuery` and `/v1` `auditedApiKeyQuery` build on it) and record in that transaction with `audit.record`/`logActivity(audit, ...)`; background jobs use `automaticAuditRecorder`.
- Every write to a tracked `collection_cards` field goes through `withCardAudit` (`lib/audit/card-changes.ts`); scan saves skip the snapshots (placement on add passes `null`, re-sort records directly).
- `audit_log` has no foreign keys and outlives what it describes; only whole-org purges delete it. Configuration history endpoints read it and keep their response shapes.
- Instance data sections (`lib/data-sections.ts`, admin App settings, flag `dataSectionSwitches`) can switch off change history: the recorder then keeps only `AUDIT_ACTIONS_READ_BY_OTHER_FEATURES`, so an action a feature reads back (limits, reverts, pick runs) joins that list. The CLI asks for the same switches (`DATA_SECTION_CHOICES` in `packages/cli`, kept in step with `DATA_SECTION_KEYS`; `matchValidation` is hosted-only) and saves them through `scripts/data-sections.ts`, which also turns `dataSectionSwitches` on for everyone when a section is off; the server reads them only at startup, so the CLI restarts it.

### Caches and in-process state

- In-process server state (locks, leases, sorter links, rate limits, machine status) is per process.
- Every in-memory read cache registers with `lib/cache-registry.ts` (the `create*Cache` helpers do it; hand-rolled `Map`s call `registerMapCache`). Token-keyed caches register with `hasSecretKeys`.
- Filtered collection summaries retain cached totals across card writes for 15 s, then refresh on demand in the background with a further 15 s stale window; broader org invalidations discard them. Collection query functions forward TanStack cancellation through `apiGet`, including auth retries.
- Repeated org reads use `createOrgReadCache`: keys carry every input; per-role filtering runs after.
- `requireOrg` bumps the org data generation after every non-GET unless `markRequestAsReadOnly`; writers outside `requireOrg` call `invalidateOrgReadCaches`.
- `invalidateOrgCardReadCaches` spares `isUnaffectedByCardWrites` caches; a new cache is card-dependent unless no card save can change it.
- `emitToOrg` flushes the org's read caches unless the event is in `ORG_EVENTS_WITHOUT_DATA_CHANGES`: status-only events (machine status, Pi state) belong there.
- Stored snapshots (`lib/stored-snapshots.ts`) compute on their own `storedSnapshotPool`; `isRefreshing` means a compute is running (a stale read waiting out its spacing is not refreshing) and failed computes back off like slow ones. Home reads the single `home-snapshot` org variant and refetches on `ORG_CARD_STATS_REFRESHED_EVENT`, never by polling. Everything Home derives from `collection_cards` (values, picks, recent cards, 14-day counts by `scanned_at`) lives in that snapshot, so `/overview` requests only fetch the picked rows by guid: a new Home figure joins the snapshot and bumps `ORG_HOME_SNAPSHOT_PAYLOAD_VERSION`. Snapshot SQL reaches cards through live collections (`collection_id` index conditions, `OFFSET 0` laterals), never an org-wide or platform-wide index scan, since deleted collections keep their cards. The Home and stats snapshot computes (and Home's pending read) run with `ORG_CARD_SNAPSHOT_TRANSACTION_SETTINGS` (nested loops and bitmap scans off, so the plan never depends on row estimates): every table read in that SQL is a lateral, since a plain join to a table there scans the whole table. The pending payload is loaded once per refresh, not per request, and a stale snapshot whose last compute outlasted `STORED_SNAPSHOT_STALE_WAIT_MS` is served without waiting.
- The stats report is one stored snapshot per scope (org or collection) holding every range's figures and a year of daily activity; `statsReportForRange` derives the requested range, so a new range-dependent figure is stored per range, never as a snapshot per range. Its per-card pass (and Home's) is an index-only scan of `collection_cards_inventory_group_idx`: a new per-card input joins that index after the grouping columns, and only the top cards read table rows.
- `GET /collections` takes card counts from `collection_card_stats` only for collections with no dirty mark (`loadStoredCollectionCardCounts`) and counts the rest exactly.

### Queued operations

- Large operations are `bulk_jobs` worked through in chunks by `lib/bulk-jobs/scheduler.ts`: at most `BULK_JOB_MAX_RUNNING_ORGS` organizations at once per process, one job at a time per org, and organizations take turns after every chunk. A new large operation is a job kind with a handler, never its own background loop.
- `cardsFromLocation`, `csvImport`, `reprice` and `repriceUndo` queue only above `BULK_JOB_INLINE_MAX_CARDS`, with flags `backgroundBulkActions` and `queuedOperations` on, and only when the request sends `canRunInBackground`: older store apps would read zero counts as done. Their `subjectGuid` is random, so older apps never show them as raw keys.
- `bulk_jobs.server_url` names the server that queued a job, so a server restarting on a shared database only picks up its own.
- The person who started a job gets a `bulk_job_notices` row in the finishing transaction (kept `BULK_JOB_NOTICE_RETENTION_DAYS`), a toast and a `backgroundTasks` push; never while impersonating. Failed jobs stay in `bulk_jobs` until retried or dismissed (intake ones can't be dismissed).
- The queue is shown to its organization on Background tasks (web `/app/background-tasks`, Expo `background-tasks`, from the desktop sidebar, the footer (always there, also when idle), the bell and the account menu) and to staff on Admin > Queues (`GET /admin/queues`, desktop web), which also lists `price_sync_follow_ups`. Neither polls: the first follows `bulk_job_progress`, the second has a Refresh button.
- Chunks run inside a transaction: never look up catalog cards through `db` there, resolve them into the plan first.

### Plans and billing

- A plan feature or limit is a `shared` key (`PLAN_FEATURE_KEYS`/`PLAN_LIMIT_KEYS`) plus its check, applied on create/enable only. Exceptions, both checked on every request in `requireOrg` and the stream (402, never 403): `membersPerOrg` (`member_seat_limit`) and `organizations` (`organization_membership_limit`, flag `organizationMembershipLimit`), which counts a user's memberships in orgs whose plan has a limit in join order (Business is unlimited). Memberships seen while their org had no limit or the flag was off are stored in `organization_membership_grants` and stay unlocked; billing routes use `requireOrgWhileMembershipLocked` so owners can still upgrade.
- The landing pricing section (`features/landing`) lists every plan key: a new or widened plan feature or limit updates its `landing:pricing` copy (all locales, `plan-bullets.test.ts` checks) in the same change. One still behind a feature flag goes in shared `PLAN_KEY_RELEASE_FLAGS`, which keeps it off the page until that flag is on for everyone.
- `businessTools` is "Buy and sell" in copy.
- Admins preview tiers with `X-Plan-Preview`, so plan checks go through `plan-config`, never `org_billing.plan`.
- Read prices via `findPlanPriceId`, never env vars. The webhook derives the plan from the price ID. `org_billing` is written only by `syncOrgBillingFromStripe`. The one exception is the demo seeder (`scripts/seed-demo-org.ts`), which gives its own org `business` with no Stripe ids.
- The API overwrites the portal's default config per process, so dashboard portal settings don't stick.

### Public API and webhooks

- `/v1` is defined once in `shared` (`schemas/public-api.schema.ts`, `PUBLIC_API_ENDPOINTS`): a new endpoint needs a registry entry, schemas and a handler in `routes/v1/index.ts`, then a regenerated `openapi.json`.
- `/v1` follows Scryfall conventions (`object`, snake_case, list envelope), not `{ success, data }`.
- API-key queries run through `apiKeyQuery(orgId, ...)`; a `/v1` query on a new table needs a migration grant and an `api-service-policy-*` policy.
- Sync API keys (`mvsync_`) are platform-level; `/sync-api` checks `SYNC_API_KEY_PERMISSIONS`.
- `/public/*` has no per-IP limit (no proxy restores the client IP): share links are limited per token.
- `emit*Webhook` only enqueues; deliveries use `safeLookup` and no redirects. A new event needs `WEBHOOK_EVENTS`, an `emit*` in `lib/webhooks/events.ts` and translations.

## Cards and prices

### Game adapters and fields (multi-TCG)

- One adapter per game in `server/src/lib/adapters/<game>/`, registered in `card-search/resolve.ts` and `lib/sync-job/sources.ts`, plus a `Game` row. A new game also joins `CARD_RIGHTS_NOTICES` (web `CardRightsNotice`, shown on every public page with cards).
- Per-game quirks (names, set codes, linking keys, `rarePrintingSql` choices) live in each adapter: read it before changing a game, and put new game-specific behaviour there.
- Never hardcode source fields: read through the game's `fieldDefinitions` and `getByPath`/`getCardValue`.
- Field definitions come from shared `buildFieldDefinition`; `boolean` always gets `BOOLEAN_FIELD_OPTIONS`. `getCardValue` normalizes booleans to `"true"`/`"false"`/null and dates to `YYYY-MM-DD`.
- Rules store field keys only; anything new that stores a field key goes in `lib/field-renames.ts`.
- Rules evaluate `toRuleCard(...)` with `withScanRuleFields`; never save a `$scan` card. Text comparisons are trimmed and lowercased.
- TCGTracking (`lib/tcgtracking/`, English only) wraps sources in `TCGTRACKING_GAMES`: linked cards get `tcgtrackingProductId`, missing cards become `tcgp-<productId>` fallbacks, covered fallbacks get `supersededByCardId`. Products a primary card already prices as a finish or stamp never become fallbacks.
- Several TCGplayer products can share one `scryfall_id` (regular, Foil Etched, Surge Foil, each double-sided token pairing). MTG keeps Scryfall's own `tcgplayer_id` over our link (`prefersPrimaryProductId`), stores separate foil products as `tcgtrackingFinishProducts`, and leaves a token with several possible backs unlinked.
- TCGplayer SKUs (`lib/tcgplayer-skus.ts`) match the copy's exact finish and stamp or stay blank: never fall back to another variant of the product.
- Pokémon (`fallbacksForEveryPrinting`) makes every TCGplayer card product TCGdex lacks its own card: whole unaligned groups (Prize Pack, Deck Exclusives, Classic, staff promos) and extra printings sharing a number in an aligned set (ball patterns, error prints), excluding `isNonCardProduct`. Pokémon has no regular-printing preference, so same-art printings are chosen by image distance, except for the Play! Pokémon stamp.
- Play! Pokémon stamp matching works like the printed language code: clients run shared `detectPlayPokemonStamp` (template search in fixed areas) inside `printingMarksPayload` and send it through `appendPrintingMarksFormFields`; text and image-upload routes detect it from their card image. The server swaps the leader for the closest same-name printing whose stored `play_pokemon_stamp` (adapter `playPokemonStampSql`: Prize Pack set or "Play! Pokemon" product names) agrees, and text ranking uses it after the language code.
- Double-faced cards need `SyncSourceCard.backImageUrl` (sync embeds `back_embedding`) and `PlayingCard.backImage`.
- TCGdex images fall back from `assets.tcgdex.net` (Canada) to `assets.eu-west.tcgdex.net` on any failed answer (404 included), timeout or network error (`IMAGE_FALLBACK_HOSTS`, `fallbackImageUrl`, used by the image proxy and sync image fetch); the hostname is undocumented upstream, found by probing.
- Pokémon stamps are TCGdex variants inside one card (`PlayingCard.stamps`); a copy's `collection_cards.stamp` is priced on TCGplayer only. Only 1st Edition is detected (`detectCardStampRgba`).
- One Piece printed language code is detected structurally by shared `detectPrintedLanguageCode` and sent as `printedLanguageCode`; no template region (art misreads).

### Finishes and foil

- Finishes come from the adapter (`PlayingCard.foilTypes`, `finishPrices`); `cardPriceFor` takes `{ isFoil, foilType }`. Never detect the foil pattern (which kind of foil) from the photo.
- The sorter foil nudge and LED colour-shift check were removed (migration 0295 dropped their org settings); org settings responses still send `foilDetectionEnabled: false` (`ORG_SETTINGS_RESPONSE_FIELDS_FOR_OLD_APPS`) because store app versions require it in their settings form. Firmware still answers the nudge command, unused.
- `foilOnlyFoilType` forces foil on every save, so it comes only from catalog finish data, never a missing price.
- Every save path decides foil through `resolveScanFoilType`; forced and foil-only finishes stay authoritative. It has two detection inputs:
  - MTG's collector-line star, the only photo foil signal (web and Pi host warp only its band from the camera frame at `PRINTED_FOIL_MARKER_CROP_WIDTH` card scale through `detectPrintedFoilMarkerOnCard`, Expo reads the OCR crop with `detectPrintedFoilMarkerRgba`; never the 448 px embedding image; PaddleOCR can't read it).
  - The LED color shift check, the only look-based detection (flag `foilLightingDetection`, org setting `foilLightingCheckEnabled`, detection method `colorShift`, the only `foilDetection` method `resolveScanFoilType` accepts; desktop web/Electron only so far, so the Pi host has no look-based foil check; only on sorters with saved `devices.foil_lighting_settings`, since there are no default settings): `executeScanFoilLighting` takes an unlit frame and then one frame per chosen single strip LED, the adapter dewarps every frame with the scan's own contour, and `detectFoilFromColorShift` (`foil-color-shift.ts`) marks foil when the mean color change (red and green share of the light each LED added; each pixel is weighted by the LED light it got and fades out towards clipping, never dropped at a brightness level) over every pair of lit frames reaches `colorShiftThreshold`. The earlier bright-pixel check was removed: never decide, calibrate, weight or log by counting bright or clipped pixels, a brightness cutoff or a brightness percentile, only by the weighted mean color change. On single-attempt scans the web starts it as soon as the card outline is found, so it runs while the card is identified (frames go to their own scratch canvas, never the scan canvas); it is cancelled and the strip restored before any control card, removal, duplicate, unmatched or next-capture step, and cards that need no check (`needsFoilLightingCheck`) discard it. Consensus scans run it after the match. Without a result the card is saved without a foil check, never falling back to another one. With `sorterLeds` on it ends by sending the scan lighting itself (`sorterLedCommands`), not the state it found, so a strip that was dark at the start is lit for the next card. It never runs with exposure on auto (bright cards blow out); on a browser webcam locked above the check exposure the web drops to it for the check and puts the saved one back before the strip is restored; a camera locked below that exposure is left alone (Windows webcams only apply doublings, so a request for 400 runs as 625).
  - Per-sorter tuning (flag `foilLightingCalibration`): `devices.foil_lighting_settings` holds the LEDs, `colorShiftThreshold` and check exposure (null means the sorter isn't calibrated and the check doesn't run; a missing `cameraExposure` keeps the capped scan exposure, `foilLightingDetectionCameraExposure`). Migration 0297 cleared every stored calibration and setting when the measurement moved to weighting; a change to the measurement clears them again. The Camera page calibration measures foil and non-foil stacks under every single LED at the exposures picked on the page and must capture through the same shared `captureFoilLightingCards` as scans, starting from the scan lighting (a separate capture read cards about 1.7 times darker than scans). Each measured card stores `colorShiftByLedPair` (every LED pair, `ledPairIndex`) per exposure, so any LED subset scores as the mean of its pairs. Measured cards are kept per sorter in `foil_lighting_calibration_cards` (hard-deleted by Start over) so misread cards can be added later; cards removed in its log stay stored with `is_removed` and leave the samples, never the numbering. Shared `optimizeFoilColorShiftSettings` picks the threshold with the lowest expected error when a card reads differently from scan to scan (`FOIL_COLOR_SHIFT_CALIBRATION_READING_SPREAD`), never the narrowest perfect split, and only searches exposures every kept card was measured at, at least two LEDs and thresholds of at least `FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD`. The strictness slider only moves the saved threshold. Each scan stores its color shift in `collection_cards.diagnostics`.

### Catalog sync

- Only sync calls upstream APIs, with `CARD_API_USER_AGENT` on every outgoing request. Everything else reads `card-search/stored-cards.ts`, and an unsynced card is "not found".
- Nightly card sync runs on a GitHub runner (`card-catalog-sync.yml`), invisible to the server except via the 60 s signature check.
- `cards.data` is the source's raw card (read through `normalizeStored`), one entry per artwork; every `cards.data` write also sets `collector_number`.
- Sync plans through `planCardSync` and writes through `buildCatalogCardRow`. `cards.source_data_hash` sends only changed cards, so a new stored column derived from `data` joins the hash. `hasPartialData` stubs never overwrite a stored row.
- Source fields that change daily (prices, price timestamps) are left out of the hash via the adapter's `volatileDataKeys`/`withoutVolatileData`, keeping ids; otherwise every sync rewrites the catalog and refills its match flags.
- MTG sync stamps `scryfall_land_cycle` (Scryfall `is:` land cycles, built-in list plus live searches) only on cards in a cycle: an empty key on every card would rewrite the whole MTG catalog. A failing cycle search fails the sync before writing, so tags never flicker.
- MTG sync stamps `scryfall_symbol_set` (from `/sets`: the ancestor set with the same icon) only on cards whose set prints another set's symbol (PLCI prints LCI's), so promos share their parent's `setSymbol` printing-mark group and marks can't pick a promo over the regular printing on noise. A failing set list fails the sync.
- Pruning runs only after a complete fetch: a source that skips cards on errors calls `markSyncFetchIncomplete`; prunes over `SYNC_PRUNE_MAX_SHARE_OF_STORED_CARDS` are refused.
- Catalog images are embedded portrait (`toPortraitCardImage` turns landscape 90° clockwise); a no-detection fallback crop is portrait too (`getDefaultCardDewarpContour`).
- Every embedding write stamps `CARD_EMBEDDING_VERSION`; bump it when normalization or embedding input changes. Swapping the embedding model is a breaking migration.
- Self-hosted installs import catalogs from the `card-catalogs` release (`card-catalog-sync.yml` publish job, `lib/card-catalogs/`, shared `card-catalogs.ts`) instead of syncing. Imports refuse a manifest with another `CARD_EMBEDDING_VERSION` or `PRINTING_MARK_VERSION`; a new `cards` column the import must copy, or any change to the file format, bumps `CARD_CATALOG_FORMAT_VERSION`. Match flags are never exported (the import sets `updated_at`, so they refill).

### Collection cards

- `collection_cards.card` is a slim scan-time copy referencing `cards` by `(game, lang, card_id)`, not a foreign key. Write through `toSavedCardSnapshots`; every read returning cards goes through `hydrateSavedScans`/`hydrateSavedCards`. It keeps its saved prices (`pricesAtScan`): never refresh prices inside it.
- SQL over many collection rows reads generated `card_*` columns, never `cc.card ->> ...`; catalog fields come via `cardCatalogJoinSql`. Long lists page on the server.
- Grids and storage lists filter through `CardFilters`/`cardFilterSql`; price filters use `scannedCardPriceSql`, so they throw without pricing.
- The duplicates sort (`$duplicates`, flag `duplicatesSort`, collection grids only) orders by the copy count of the grouped-tile key within the filtered rows: ranked lists count it in an inner select (window functions can't nest), and lists ranking by `cardSortKeySql` alone (storage) ignore it.
- Searches default to the collection's language (`cardSearchLanguageOrCollectionDefault`; `lang=all` searches every language).
- `matchesEnglishCardNameSql`'s `IN (subquery)` must never share an `OR` with indexed matches (forces a sequential scan): add it as its own `UNION ALL` branch restricted to `lang = ANY` the game's non-English languages.
- Moving cards between collections is same-game only and clears `bin_number`.
- Moving selected cards by rules (flag `bulkMoveRules`): `POST /collections/move-by-rules` takes the rules and their destinations, and the `moveByRules` job matches each chunk's cards as it moves them (`lib/move-by-rules.ts`, catalog reads through `hydrateSavedCards` on its own single-statement pool); never match the whole selection before the move. Clients only show an example from the 50 most recent cards of the source collections (shared `previewMoveRules`, which builds rule cards through the same `moveRuleCard` as the server). Destinations deleted while the job runs are skipped, so those cards stay. The rule editor takes its fields from the selection's game through `RuleFieldScopeProvider`, never the active collection, without bin or collection copy fields.
- Deck links (Moxfield, Archidekt) are fetched only by the server (`lib/deck-links/`, `POST /cards/deck-link`) and turned into CSV import rows, so they reuse the CSV preview and import; Moxfield's API refuses unapproved user agents (`failure: "unavailable"`).
- Dropped Scryfall/Moxfield/Archidekt cards and deck links are handled by the web `useExternalCardDrop` (desktop collection grid only); the keyboard alternatives are Add card and the import dialog's deck link field.
- CSV exports are built on the server (`lib/card-export.ts`) and never call TCGTracking. For Buy and sell orgs pricing in USD, the TCGplayer format lists each SKU at its copies' highest sell price. With flag `exportListingChoice` clients ask on every card export, whatever the format, whether it goes to a marketplace (shared `exportMarketplaceChoices`, the adapter's own `marketplace` first) and send it as `listedOn` (null means none); `lib/marketplace-export.ts` marks the copies listed there, and prices in the file use that marketplace's adjustment. A missing `listedOn` (store apps, flag off) keeps the old behavior: only the TCGplayer format marks, in USD. The flag also releases Cardmarket in `MARKETPLACES`. Imports: shared `parseCollectionCsv` detects the format, `lib/collection-csv-import.ts` matches by id, then set plus number, then name.
- Cards an export can't match to a product (flag `unmatchedExportCardsWarning`): formats bound to TCGplayer, Cardmarket or Card Kingdom declare `productMatch`, and a request with `includesUnmatchedCards` gets JSON with the CSV and shared `unmatchedExportCards` instead of the bare CSV (store apps don't send it). Clients list them after the download. Card Kingdom's file has no ID column, so its match is the copy's `cardKingdomPrice` product.
- Custom CSV exports (flag `customCsvExports`, plan feature of the same name, checked on create only): an org's `csv_export_templates` row (one game, ordered columns) becomes an ordinary export adapter through shared `customExportAdapter`, keyed `custom:<guid>`, so every export menu and route treats it like a built-in format. Its optional `marketplace` (needs `exportListingChoice` and `businessTools`; a missing one in a request keeps the stored value) is only the suggested answer to the marketplace question. Templates never offer a game's own price fields (`csvExportTemplateFields`); the `price` copy column reads the org's price source.
- Scan images go through `resolveScanImageUrl`. Scan photo downloads are rendered by the server (`lib/branded-scan-image.ts`) since presigned URLs lack CORS.
- Stats that must survive deletes read `scan_stats`/`org_daily_scan_usage`. Scan timeline buckets use the client's IANA zone: clients must send `deviceTimeZone()`.
- Heavy card stats are stored snapshots (`lib/stored-snapshots.ts`, `collection_card_stats`, `org_card_stats`) marked dirty by triggers: a new column those stats read joins the trigger comparison.

### Prices

- Every shown price is one stored record, never computed (no median, average or min across products, printings or finishes). A card resolving to several products, variants or editions gets no price (`onlyPriceRecord`). Missing prices are a dash (`MISSING_PRICE_TEXT`).
- A price is used only when card, finish and stamp all match, never a stand-in (foil for regular, one foil type or edition for another, a stamp's base card, the price saved at scan): shared `cardPriceFor`/`mainPriceAppliesToFinish`, SQL `joinedScannedCardPriceSql`/`mainPriceAppliesSql` and `lib/reprice.ts` follow the same rule and stay in step. The flat foil price covers only the foil types in `mainFoilTypes`; a foil copy without a type gets it unless `hasSeveralFoilTypes`; other foil types need their own `finishPrices`. Changing the rule bumps `CARD_PRICE_RULES_VERSION` and `ORG_HOME_SNAPSHOT_PAYLOAD_VERSION`.
- Prices saved inside `collection_cards.card` serve only comparisons with the scan (`pricesAtScan`): every reader strips them (`withoutSavedPrices`, `cardWithoutSavedPricesSql`). Pass `foilType` and `stamp` with `isFoil` wherever a copy is priced.
- A copy whose `language` is set and differs from its price record's language has no TCGplayer or Card Kingdom price: SQL `isInPricedLanguageSql`, `applyStoredPricesToScans`, `repriceInputsFromRow` and `/v1` `copyPrices` stay in step. Cardmarket sells every language under one product, so its price applies to copies in any language (`allLanguagesPricesOf`, `ALL_LANGUAGES_PRICE_KEYS`), and a Magic printing without its own Cardmarket ID uses the English printing's.
- Pokémon products sold in 1st Edition and Unlimited (`editionSubTypes`) price each as a stamp; a copy without one has no price and no SKU, on Cardmarket too since it mixes both editions in one product. A missing 1st Edition stamp in a photo never sets Unlimited.
- Card Kingdom keeps a buy price on cards it isn't buying (over 40% of its list), so "on the buylist" is only `isBuying` (`cardkingdom_prices.buylist_qty` above 0), never a buylist price; before the first price sync that stores it, rule cards read null (neither yes nor no). Rules read both through `cardKingdomPriceRecordFor` (flag `cardKingdomBuylistRules`, Magic only).
- Cardmarket prices a foil-only card from its foil column. `listsFoilOnlyCardsAsRegular` is for games whose guide has no foil column (`whenSoleFinish`) or whose regular column is always the base finish (`always`, Pokémon). Card Kingdom matches by Scryfall ID only.
- `card_prices.rules_version` and `card_price_history.starts_new_price_basis` mark prices that moved because `CARD_PRICE_RULES_VERSION` or the card's Cardmarket product changed: trends and biggest movers never compare across that day, and price warnings and held prices skip that change.
- A TCGplayer price that is the lowest listing (no market price) is labelled as such (`isLowestListing`), never as the market price.
- Cards are linked to TCGplayer products only during catalog sync (`lib/tcgtracking/merge.ts`), one card per product; an adapter's `productMatch` runs there, never when prices are read, and a product several cards claim goes to the one whose number or set fits, else to none. Only `severalCardsShareOneProduct` games (MTG and FAB foil and regular printings) share products. A number alone never links: the names must agree too (`productNameAgreesWithCard`). Adapters never return their source's own prices.
- Source product IDs (TCGdex and others) are often another card's: IDs that disagree with the card are stored as `tcgtrackingRefusedProductIds`, which the TCGTracking adapter drops from main, finish and stamp products in both JS and SQL.
- Pokémon, One Piece and Gundam (`linksCardmarketProducts`) take their Cardmarket ID from the linked TCGplayer product (`tcgtrackingCardmarketId`, 0 means the source's ID belongs to another card), since TCGdex gives several cards the same one; other Pokémon languages copy it through `POKEMON_CANONICAL_LANGUAGE_DATA`. A Cardmarket name shared by several products gives no price, even when only one has one.
- MTG USD prices come only from TCGplayer (through TCGTracking), never from Scryfall's `prices`: a card TCGplayer has no price for shows a dash. A card whose only foil is a separate product (Surge Foil) takes that product's price as its foil price (`soleSeparateFoilProduct`).
- Never read `card.price` for display or totals: use `cardPriceFor`/`formatPrice` (web `usePriceSource().priceOf`) or server `loadOrgPricing`. Currencies never mix.
- Below NM, TCGplayer uses the condition's SKU price when synced, else NM times the condition multiplier; SQL totals use multipliers only.
- Sell prices come only from pricing rules: card fixed price, then a legacy card margin (converted to a fixed price on the next reprice), then the stored rule price (`collection_cards.rule_sell_*`, written only by `lib/reprice.ts` through shared `evaluatePricingRules` over `sellPricingRules`), then the "Everything else" `fallbackRule` applied live to the market price; keep `cardSellPrice` and `sellPriceSql` in step. The old `defaultMarkupPercent`/`rounding` survive only as the seed for `fallbackRule`. Never-priced cards (`rule_priced_at IS NULL`) are priced in the background after `emitCollectionCardsChanged` (`lib/new-card-pricing.ts`). Rules only read inputs in the org's currency. A rule is created and edited on its own page (desktop web, and phones with flag `mobilePricing`) and saved through `PUT`/`DELETE /business/pricing-rules/:id`; the pricing settings draft only reorders and switches rules. `PUT /business/settings` merges `sell` (`mergeSellPriceConfigUpdate`) so store apps without rules never wipe them.
- The `collection_cards_clear_rule_price_date` trigger clears `rule_priced_at` when a card's pricing inputs (condition, finish, stamp, card, language, cost) change; a write path that changes one calls `priceUnpricedCardsSoon` after commit. In a rule, the cost margin beats the highest price and rounding never exceeds that highest price.
- Price warnings (flag `priceWarnings`, `sell_config.priceWarnings`): `card_price_watches` holds each copy's last reviewed market and rule sell price, and `checkOrgPriceWarningsAfterPriceSync` (scheduled price sync only) compares against it. Changes the user makes (reprice, condition, price source, limits) move that baseline silently, so only the market can raise a warning.
- Held price changes (flag `priceChangeApprovals`, `sell_config.priceWarnings.holdsLargeChanges`, needs price warnings and nightly repricing on): only the nightly reprice holds, never a reprice someone starts and never a card's first price. `held_card_prices` has one row per waiting copy, rewritten by every reprice (`replaceHeldPrices`), so a change that falls back under the limit clears itself. Approving writes the stored price, Keep current pins it as the card's fixed price. `collection_cards.rule_sell_limit` records which limit set a rule price.
- Marketplace pricing (flag `marketplacePricing`, `sell_config.marketplaces`): every price that leaves for a marketplace (uploads, exports, extension listings, price updates) goes through `loadMarketplaceSellPrices`/`adjustedSellPrices`, never `cardSellPrice` alone. Sending after a reprice (`marketplace-auto-price-updates.ts`) runs after commit, only for reprices and approvals made in the app: the nightly price sync never sends prices to a marketplace.
- Grids never sort by a game's own price fields: `cardSortableFields` adds `$price.usd`/`$price.eur`.
- `scripts/sync-prices.ts` is scheduled only (hosted: `price-sync.yml`). TCGplayer prices come from TCGTracking per set, refetched only when its modified markers change.
- On hosted, once the GitHub variable `PRICE_SYNC_REPRICES_ON_SERVER` is `true`, the runner only downloads prices: `--follow-up-on-server` calls `POST /sync-api/prices-synced` (sync key permission `prices_synced`), then polls the `GET` so a failed organization fails the workflow. The server runs nightly repricing, price warnings and collection value snapshots one organization at a time from `price_sync_follow_ups` (SQL in `lib/price-sync-follow-up-queue.ts`, loop in `-loop.ts`), only after flags and plans have loaded and only rows its own `WEB_URL` accepted, so another server on the same database never picks them up. A repeated or older `syncedAt` only requeues failed organizations; a newer one within `PRICES_SYNCED_MIN_INTERVAL_MS` of the last gets a 429 with `Retry-After`; retries wait `PRICE_SYNC_FOLLOW_UP_RETRY_AFTER_MS` and add to the saved counts. Without the argument (self-hosted, Pi) the script runs the same queue itself as `PRICE_SYNC_FOLLOW_UP_IN_SCRIPT`, so follow-up work goes in `followUpOrg` (`lib/price-sync-follow-up.ts`), never in the script. It checks flags with `isStaff: false`: test nightly holds and warnings by adding an organization, not with the staff stage.
- `card_price_history` (cents, one row per card and UTC day, only changed rows) is written only by `refreshCardPrices`; clients fill gaps with `cardPriceHistorySeries`.
- `refreshCardPrices` reads `cards.data` through the adapter's `priceRefreshDataSql` when set (Scryfall drops `SCRYFALL_KEYS_UNUSED_BY_PRICING`, ~74% of the bytes): pricing that starts reading one of those raw keys must take it off the list.

## Scanning

Scan decisions live in `shared` (`runScanWorkflow`, `runScanDisposition`, scan plans, identify helpers), never only in a React hook or a separate Pi algorithm. Camera, inference, serial/GPIO, HTTP and UI effects stay in adapters; new host state goes through org-scoped session snapshots/events. Checklist: `CONTRIBUTING.md#shared-scanning-features-and-pi-host`.

Scan timing diagnostics are opt-in and org-scoped, retain at most 500 records in server memory until restart/cache clear, and must never change scan ordering or invalidate inventory caches. The Expo scan tab reports as source `browser` (store app versions and the server accept nothing else); the report UI is desktop web/Electron and Pi mobile web.

### Card matching

- Matching is in-memory (`lib/card-match-index.ts`, brute-force cosine per game and lang, never SQL). `cardDistanceSql` only scores an explicit id list; a new SQL nearest-neighbour query needs its own index and `hnsw.iterative_scan`.
- Segments hold int8 embeddings and interned text: read rows via `cardIdOfRow`/`nameOfRow`/`setCodeOfRow`/`collectorNumberOfRow`.
- Identify's nearest-face search runs in `worker_threads` (`lib/card-match-search-pool.ts`, `CARD_MATCH_SEARCH_WORKERS`, 0 keeps it on the main thread). The arrays in `CARD_MATCH_ARRAYS_SHARED_WITH_WORKERS` must stay `SharedArrayBuffer`-backed or the search falls back to the main thread; `card-match-worker.ts` is its own tsup entry and imports only `card-match-nearest.ts`.
- Loading uses `backgroundLoadDb` (own pool, intentional RLS bypass). A 60 s signature check reloads changed games once their signature has been stable for `CARD_MATCH_INDEX_RELOAD_QUIET_MS` (at most `CARD_MATCH_INDEX_RELOAD_MAX_DELAY_MS` late), since runner-side syncs and printing-mark batches change it every minute and each reload pulls the whole segment; `refreshStoredData` sets `updated_at` so other processes notice.
- Snapshots (`lib/card-match-snapshots.ts`): bump `CARD_MATCH_SNAPSHOT_FORMAT_VERSION` when segment fields, quantization or interning change.
- Adapter match flags are stored on `cards` and refilled in the background when stale; sync never writes them, so every write to `data`, `set_code` or `card_id` must set `updated_at`.
- `collections.match_languages` (flag `collectionMatchLanguages`) narrows `match_all_languages` to exactly those languages (the collection's own `lang` is not added); empty means every language. Read it only through shared `collectionMatchLanguages`, and pass `matchLanguages` along wherever a `CollectionMatchScope` is built, or that path searches every language again.
- Regular printings beat promos and list reprints of the same art (`rarePrintingSql`, `regular-printing-preference.ts`, catalog art within `REGULAR_PRINTING_MAX_ART_DISTANCE` of the leader): a same-art promo never wins on image alone, a promo with its own art does. A confident printing mark or explicit preferred set still wins.
- The ambiguity check compares the leader with the nearest different card (`sameCardAsLeaderFlags`: the leader's name, or its set code and collector number in another language, is the same card). With no different card in the top results the search widens to `CARD_MATCH_WIDE_RUNNER_UP_SEARCH_LIMIT`, and every same-name printing within `PRINTING_MARK_MAX_LEADER_DISTANCE_GAP` of the leader joins the candidates. All-languages collections prefer a close same-card printing in the collection's language.
- Sort by game: identify routes take `matchGameKeys` and keep the game whose nearest face is closest (`closestGameResult`, so an ambiguous match in the collection's game beats a farther match elsewhere); a card from another game is only a sort-only scan, never saved.
- All-games collections (`collections.sorts_by_game`, flag `gameSortCollections`) have no game and use the org's game-less preset (seeded `skipSaving` with a catch-all): each bin holds one `scanGame equals` rule (shared `gameSortBinRules`/`gameSortBinGameKey`), `matchGameKeys` is `gameSortMatchGameKeys` of the bins, identify is game-only (`findGameOnlyMatch`: nearest face across only those games, no OCR, printing marks or ambiguity check), `/cards/by-text` answers 200 `success: false`, and `cards-add` refuses saves.
- Identify requests go through shared `requestIdentifyWithRetries`; a `ScanIdentifyRequestError` never triggers the server-vectorize fallback. Image searches pass `IDENTIFY_IMAGE_REQUEST_TIMEOUTS_MS` (short first try, longer retries); text and upload requests keep the long timeout. `/by-vector` answers with a `Server-Timing` header and logs requests slower than `SLOW_IDENTIFY_REQUEST_LOG_MS`.
- An image match the text read can't replace or confirm is `lowConfidenceMatch` whenever it was unsure (`isUnsureImageMatch`): text off, busy, unreadable or disagreeing, and on the no-detection fallback.
- Any SQL comparing a scan to `cards` adds `matchingExclusionFilter(scope)`.

### OCR and printed marks

- `scanOcrMode`: `when-unsure` reads text only after an unsure image match; `every-scan` always.
- OCR replaces the image match only when unsure or OCR confirms the printing (`prefersTextMatch`), never on an unconfirmed name; thresholds `UNCONFIRMED_TEXT_MATCH_MAX_DISTANCE_GAP`, `OCR_MATCH_MAX_IMAGE_DISTANCE` (`OCR_CONFIRMED_MATCH_MAX_IMAGE_DISTANCE` once confirmed). Text confirmation needs `OCR_PRINTING_CONFIRM_MIN_NAME_SCORE` unless the adapter reads the collector line strictly, and a text pick at or past `DISTANCE_THRESHOLD` is flagged `lowConfidenceMatch`.
- Text and printed-number matching use the in-memory index; `lib/card-name-trigrams.ts` must stay score-identical to pg_trgm `similarity()`.
- OCR runs one job at a time. Scan reads pass `refusesWhenOcrIsBusy` and get `OcrBusyError` past `OCR_QUEUE_MAX_WAITING_SCAN_JOBS`: `/cards/by-text` then answers 200 `success: false` (never 5xx, which clients retry) so the image match stands.
- The detector only finds upright text: vertical or diagonal print needs the region's `rotationDegrees` (how far the text is turned clockwise). Rotated regions are read at their fixed box, never anchored.
- Server OCR is PaddleOCR on onnxruntime-node (`lib/paddle-ocr.ts`). The v5 recognizer needs input height 48; the small v3 detector is deliberate (v5 server is ~9x slower on a Pi).
- Printing marks separate same-art printings (`PRINTING_REGIONS_BY_GAME_KEY`, adapter `printingMarkGroups`); clients sample them from the camera frame (`printingMarksPayload`), never the 448 px image. Changing an area, channel, grid or group key bumps `PRINTING_MARK_VERSION`.

### Identification flow

- Web live scanning always works on a frame of at most `LIVE_SCAN_FRAME_MAX_EDGE` (1080p) even when `saveFullResolutionScanPhotos` opens the camera at 4K; only the saved photo is warped from a native-size copy of the same video frame (`drawFullResolutionVideoFrame`, contour scaled up).
- The settle delay (`captureSettleDelayMs`) is a minimum: web and the Pi host (`grabSettledCameraFrame` `minimumWaitMs`) keep checking stillness during it, then capture at the first still frame after it (web falls back to capturing `captureStillCardTimeoutMs` later, flag `captureStillCardTimeout`, default `DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS`; the Pi host ignores it and errors instead); phone-as-camera waits on the desktop first so store app versions need no change. Expo's sorter capture checks stillness only with flag `phoneSorterScanSpeedups` (shared `captureStillCardFrame`: first still frame after the settle delay, else the sharpest frame seen once `captureStillCardTimeoutMs` runs out); with it off it waits a fixed `DEFAULT_FIXED_CAPTURE_SETTLE_DELAY_MS`.
- A card only settles on a sharp enough frame: `createSharpnessBaseline` learns each camera's usual sharpness and the settle tracker refuses frames below `SHARPNESS_BASELINE_MIN_RATIO` of it (web, phone-as-camera, Pi host retakes up to `PI_SCAN_BLURRY_FRAME_RETAKES`); web's still-card timeout captures the sharpest frame it saw. Corner detections whose outline isn't card shaped (`isPlausibleCardOutline`) are rejected as `implausible_outline`.
- Hand scanning with flag `handScanCardTracking` (web, Expo; replaces `handScanRepeatTap`) decides what is a new card only in shared `createHandScanCardTracker`, which must keep observing while earlier cards are identified: same art at the same or a continuously followed pose is the same card; an emptied spot, a changed pose after an interruption or a copy seen elsewhere is a new one. A capture is the exact settled frame, queued (Expo only with `phoneVideoFrameCapture`). `expectsDifferentCard` captures (art changed, pose did not) that identify as the previous card are glare and are dropped. `cardFingerprint` compares both possible art areas, since whole-card similarity of different cards reaches 0.92.
- Marking the last scan (flag `scanCardMarking`, desktop web `ScanMarkBar`, no sorter connected) goes through `markScannedCard`: a mark on a card still saving is held in memory and sent once the save succeeds, never written into the queued save. Its hotkeys use `HOTKEY_PRIORITY_FALLBACK` so a grid selection or open card wins.
- With both orientations on, search the last winning one first and skip the other only for a close match (`isConfidentOrientationMatch`). Web embeds the other orientation while the first request is in flight, so a second search never waits on its embedding.
- Early route (`runScanWorkflow` `routeEarly`, web, Pi host, and Expo with flag `phoneSorterScanSpeedups`, which first reads the frame for a control code because it otherwise checks codes only after a miss): an unsure image match may route before its text read when every close candidate plans the same bin. Never with removal, duplicate checks, the LED foil check, consensus, a prefetched host match or `pauseOnAmbiguousScans`. An early-routed scan is committed and flags `lowConfidenceMatch` if the final card belonged elsewhere. In `every-scan` OCR, a sure image match (`routesEarlyBeforeEveryScanText`) routes before its text read unless the read is needed for the printed language code.
- Second attempts (flag `scanSecondAttempt`, org settings `pauseOnUnidentifiedScans`/`pauseOnAmbiguousScans`, automatic sorters only, never removal): `runScanWorkflow` `secondAttempt` holds an unidentified or `lowConfidenceMatch` scan with the card still in module 1; Try again loops back to a fresh capture (never the prefetched frame), Sort anyway continues. The Pi takes the choice as the optional `resume` body (`PiScanResumeBody`), so old clients and old Pis resume as Sort anyway.
- Control cards are never saved and win over early routes. `scanner-control-code.ts` owns the versioned `mault-control:` payload: unknown keys reject, so a new field bumps `SCANNER_CONTROL_CODE_VERSION` and goes in `SCANNER_CONTROL_CODE_PARAM_MIN_VERSIONS`; cards encode the lowest version they need.
- Every adapter picks a control card's bin through `resolveControlCardBinNumber`: batch separators follow the last scanned card's bin, everything else goes to the catch-all.
- Phone-as-camera images never ride the stream: they're uploaded to `POST .../phone-camera/captures/:requestId` (held 30 s) and fetched once.

### Routing, bins and saves

- Web, mobile and Pi route through shared `resolveScanBin` (`scan-routing.ts`); corrected or hand-added cards use `resolveCorrectedScanBin`.
- Saves go through `PendingScanSavesProvider` over shared `PendingSaveQueue`, never directly; the queue stores every save before its first send. The Pi host keeps its own file-backed queue, persisted under the Mault state directory before API submission.
- Every surface saves only after the route reply confirms the card was routed (a failed route undoes its bin and pick-list bookkeeping). A connected sorter that isn't ready counts as a failed route unless hand-scanning. Web feeds on the route reply without waiting for the save (~2 s per card otherwise).
- Save transactions pass `SCAN_SAVE_TRANSACTION_SETTINGS` to `authQuery` (set in its first statement), so a locked save fails with a retryable 500. Every save round trip costs Neon latency: fold new reads into `loadScanSaveContext`. Scan images are uploaded before the transaction opens, never awaited inside it.
- A saved scan is patched into client caches (shared `cardsPageWithScannedCard`, only newest-first unfiltered first pages) and lists reconcile every `SCAN_SAVE_CARD_LISTS_REFRESH_MS`; bin counts keep their fast refresh because routing reads them. `collections_changed` with `onlyScanSaves` refreshes the collections list at most every `SCAN_SAVE_COLLECTIONS_REFRESH_MS`.
- Re-sort presets (`is_resort_mode`) are applied by the server save (`lib/resort-scan.ts`); clients send ordinary saves. Re-sorting rewrites the card's guid, so it also rewrites that guid in open picks and pending or accepted trades. Only copies scanned before `bin_sets.resort_started_at` (stamped on activation and when re-sort is turned on) are moved; later scans insert.
- A card is in its bin while `bin_emptied_at` and `location_id` are both null (a manual move to a location takes it out; removing it from a location stamps `bin_emptied_at`); `markBinsEmptied` stamps cards, so presets hold no fill state. Show a card's bin only through that rule (shared `binNumberWhileInBin`), and offer a move after a correction only when `canCorrectionChangeBin` allows it: never for chaos-sorted cards, whose bin follows scan order.
- Bin capacity is the smallest of physical size, `chaosBinSize`, `maxCards` and the claimed location's free slots (`scanBinCapacity`).
- Fill lists: each bin has a stored claim (`bins.claimed_storage_location_id`), reassigned only by `reclaimFillLocations`, never recomputed by bin order. Slots are never reused; `location_position` is 1-based: never add 1.
- Cards moved to a location get slots in scan order, never client order.
- Batch separators: the control card is never stored. The adapter marks its bin, and the next card routed there saves `starts_storage_batch` (shared `ScanRoutingContext.startsStorageBatch`). `assignBinToLocation` numbers the stack through shared `planBinStackSlots`, skipping to a new storage batch at that card.
- Bin capacity counts those skipped slots: bin counts return `storageBatchStarts` (stack indices from the oldest card) and every adapter passes saved plus pending starts to `scanBinCapacity`.
- Never put a collection's full card list in a stream payload.
- Every connected sorter is a station (tab) plus one idle standby. Background stations stay laid out (never `display: none`) so they keep sorting.

### Review and unmatched scans

- Any correct, confirm or review accept sets `is_reviewed` and clears `low_confidence_match`; `is_corrected` stays separate.
- Card recognition locations (admin App settings, flag `clientVisionWork`, `lib/vision-work.ts`): with `client`, desktop web/Electron auto-check sends embeddings and OCR readouts made from `/image/raw` photos, and `client` OCR reads scan text on the computer too: Electron local OCR first, else the browser (`browser-ocr.ts`, its own WASM worker, returns nothing until its models are loaded so scans never wait). The PaddleOCR pipeline lives in `shared` (`readOcrRegionsFromPixels` over an `OcrEngine`): the server engine resizes with sharp, the browser with `ocr-pixel-ops.ts` (Lanczos3, matching sharp). The server still computes whatever a client didn't send, and phones (mobile web, Expo) never send any.
- Unmatched scans become cards only through `lib/unmatched-promotion.ts`. Retry runs only on user-selected scans and saves matches with `low_confidence_match`.

### Web inference and memory

- An onnxruntime-web WASM `RuntimeError` or failed worker start is permanent for the page; never retry. Desktop native recognition, desktop text reading and browser text reading timeouts pause through `createLocalVisionRecovery` (retry after `LOCAL_VISION_RETRY_AFTER_FAILURE_MS`, off for the page after `LOCAL_VISION_MAX_CONSECUTIVE_FAILURES`), with a warning toast from `DesktopFeatureSync`.
- Never use the Asyncify ORT build for WASM (iOS 26 Safari uses gigabytes compiling it, WebKit bug 304810); it's only for WebGPU models (`inference-webgpu.worker.ts`).
- Multithreading needs cross-origin isolation (COOP `same-origin` + COEP `credentialless`), so cross-origin iframes need `credentialless` and auth/checkout can't rely on popups. Threaded workers load ORT glue from its own file; the bundled copy hangs.
- The web and Expo detectors run at the default optimization level (web on WASM, `alwaysRunOnCpu`); the server keeps `disabled` (onnxruntime-node 1.21 crashed in `GatherSliceToSplitFusion`).
- Server ONNX sessions (detector, Milo, PaddleOCR) take `hostOnnxSessionOptions()`: on a Pi host a fixed intra-op thread count with spinning off, so models, card-match workers and the camera helper share four cores.
- ORT versions are exact pins (web 1.30.0, Expo iOS/Android 1.30.0, node 1.31.1 on server and desktop): change one deliberately and check embeddings still match across web, mobile and server.
- Mobile Safari reloads canvas-heavy tabs: reuse scratch canvases, free per-scan ones with `releaseCanvases`, warp on the CPU (`warpRgba`), never WebGL.
- Scan elapsed time is read through `useScanElapsedMs`, never the `useScannedCards()` context.

## Hardware

### Firmware and serial

Protocol: `firmware/PROTOCOL.md`. Firmware has no bins; the app maps bin -> (module, direction).

Sketch:

- One command at a time; every blocking wait goes through `waitMs()`; pusher moves through `setServoPosition()`.
- `handleCommand` parses its line as `const char*` and prints replies directly.
- New `ModuleConfig`/`FeederConfig` fields go in `MODULE_FIELDS`/`FEEDER_FIELDS`; changing `ModuleConfig` needs an EEPROM layout migration.
- A function whose signature uses a sketch-defined struct needs a manual prototype right after the struct.
- Never start Wi-Fi from `setup()`.

App side:

- Reply matching (by `seq`), the busy guard and the route queue live in shared `SerialSession` (web `use-serial`, mobile `SorterLink`): send through `sendRequest`/`sendRawCommand`. Both `CloudTransport`s extend `SorterLinkConnection`.
- Route and feed replies go through shared `classifyRouteReply`/`classifyFeedReply`; never re-implement the reply ladder per app.
- `{"stop": true}` is the only command accepted mid-command: send it through `SerialSession.sendEmergencyStop` and treat `{"error":"stopped"}` as a terminal stop, never a routing or feed failure.
- `POST /machines/:id/commands` relays to the station tab unless the Pi host runs in process, so a remote stop is never a safety stop.
- Feeds go through shared `feedWithRetries`, which resends only on a timeout, never on an empty hopper.
- Firmware `route` feeds first when module 1 reads empty, so scan routes pass `requireLoadedCard` or they sort an unscanned card.
- A `feedNext` route feeds only after the routed card reaches its target (feeding while it fell jammed it between modules 1 and 2). Routes to module 1 never pipeline (`routeAllowsPipelinedFeed`).
- Overlapping routes (flag `overlappingRoutes`, `devices.overlapping_routes`, "Ludicrous speed" in copy, switching it on asks for confirmation, firmware 2.17.0+): `firmware/main/overlap.ino` feeds once module 1 is clear and a lower sensor saw the card, and pushes from `tickOverlappedRoutes()` in `waitMs()`. A route starts only when its whole path is free, and the `fed` event waits for the landing, so a jam never has a card released above it. `SerialSession.sendRoute` allows the next route on the `fed` event (`routeOptionsForFirmware`); the Pi controller and Pi host still run one route at a time.
- `feeder` succeeds at once while a card sits in module 1, so feeds after a routed card go through `feedNextCardAfterRoutedCard`.
- LED strips (flag `sorterLeds`) are lit only while a scan runs, at `devices.led_brightness`: switch them through shared `applySorterLedState`/`sorterLedCommands` (web `SorterLedSync`, Expo `useSorterLedSync`, Pi session loop), never per-app `setLed` calls; a failed apply is retried after `SORTER_LED_RETRY_AFTER_FAILURE_MS` while that state is still wanted, never dropped. The LED foil check waits for an idle link (`FOIL_LIGHTING_IDLE_WAIT_MAX_MS`) rather than skipping the check. LED rules (`led_rules`, flag `ledRules`) are step sequences (chosen pixels, color, effect, duration) played by firmware `ledEffect` only (`playSorterLedFlash`, 2.15.0+, no app-timed fallback), so a flash never holds the serial link; steps travel hex-packed (`ledEffectStepsHex`) to fit `MAX_CMD_LEN`, and `setLed` during an effect only changes what shows after it. Sound rules live in `led_rules` too (`sound_clip_id`, empty `steps`, migration 0289; `sound_rules` is no longer read): lights and sound each come from the first matching enabled rule that has them (shared `selectCardLedRule`/`selectCardRuleSound`), `/led-rules` returns sound rows and `soundClipGuid` only with `sounds=1` while flag `soundAndLightRules` is on, and the old `/sounds/rules` routes keep working over the same rows.
- Minimum-firmware features go in `FIRMWARE_FEATURE_MIN_VERSIONS` with a gate and a fallback; Pi controller versions in `PI_CONTROLLER_VERSIONS` (unknown `pi-` versions support nothing).
- Pusher directions are mirrored (`"left"` lands right): render through `BIN_SLOTS_PHYSICAL_ORDER`, never change routes to fix the display.
- Changing `BIN_HEIGHT_PRESETS` needs a data migration. The 3D model maps raw pulses (never percentages) to degrees.
- Serial controls require `useSerial().isReady`; hardware-editing pages use `SessionLock`. `requestPort`/`requestDevice` must be the first await in the click handler.

Boards and Wi-Fi:

- ESP32-S3 boards reboot when a USB port opens and their boot banner can answer the first `getStatus`, so identify asks again. Builds pin `FlashMode=dio`, `PartitionScheme=min_spiffs`; `esp32-flasher.ts` writes around NVS, never whole at 0.
- Wi-Fi remote: the relay is in process, so board and browser must reach the same server process. Wi-Fi is configured only over USB/BLE; never flash over `cloud`. Gate on `useSerial().hasWifi`, not board type.
- Uno R4 WiFi: Wi-Fi and BLE share the co-processor, one per boot; no joins or TLS handshakes while a command runs.

### Pi host

Scanning:

- `piHost` is true when `PI_HOST=1` or the device-tree model is a Raspberry Pi; `PI_HOST=0` forces it off. One host session per org.
- `PI_SORTER=1` selects the built-in GPIO/I2C controller (one station, other connections blocked); USB stays on `/pi-serial` with exclusive per-port claims (`lib/pi-serial-port.ts`). A missing selection never falls back to another device.
- Internal route calls use `SERVER_SCAN_ACTOR` and still run membership/RLS/plan checks; never persist bearer tokens.
- Browser scan-status polling is single-flight with a five-second deadline across host lookup, authentication and response reading; scope changes or the last unsubscribe abort it, and late results never replace current state.
- Host scans keep their collection lock across browser releases; only host cleanup releases it.
- Automatic browser attachment must never move servos or run the self-test.
- Host prefetch may run side-effect-free `matchFrame` early, used only while `piMatchInputsKey` is unchanged; QR commands, removal and disposition never run speculatively.
- Browser-mode vectorizing (`vectorizeOn: "browser"`) is offered only with `piHost`; `crypto.subtle` is missing on plain HTTP, so hashing falls back to `fast-sha256`.
- Browser vectorization also backfills printing marks from original-size portrait pixels through the shared catalog sampler, with version/shape validation and server-owned groups; cards and reference sums persist together in batches of 250, and only persisted cards count as read.
- Host Bluetooth uses BlueZ/Bleak through the system Python helper; keep NUS UUIDs in shared.
- The GPIO controller starts without a PCA9685 (or I2C bus) and reports `servoDriver: "missing"`; driver setup runs lazily and again after a power loss (MODE1 sleep bit), so never initialize it unconditionally at startup.
- The Pi scan session never imports `db`, routes or server-only state: it goes through `piScanApi()` (`lib/pi-scan/existing-routes.ts`), in process (`local-api.ts`) or to mault.xyz (`remote-api.ts`, `/pi-link/device/api/*`). Session-only work (context, matching, OCR, control-card targets, host locks, events) lives in the unmounted `/scan-host` router, reached only through `requestAsScanActor`; the hosted proxy accepts only `PI_LINK_ALLOWED_ROUTES` as `pi_hosts.active_scan_user_id`, so a new session call needs a `/scan-host` route or an allowlist entry.

Linked Pis (hosted mode, in progress; memory `project_pi_hosted_mode`):

- Pair through `POST /public/pi-link/pairings` (poll secret in `X-Pi-Pairing-Secret`, never the query), an owner/admin claims at `POST /pi-hosts/claim`, and the next poll receives the `mvpi_` token once (only `pi_hosts.token_hash` is stored). Quick setup (flag `piQuickSetup`) reverses it: an owner/admin makes a setup code (`POST /pi-hosts/setup-codes`, only its hash stored in `pi_host_setup_codes`), clients build `mault-config.txt` with shared `buildPiSetupConfigFile` (the Wi-Fi password never leaves the device), root `boot-config.py`/`setup-hotspot.py` hand the code over in `/var/lib/mault-system/setup-code`, and the Pi redeems it before falling back to a link code. A new Pi reaches clients only through its first `PI_HOST_STATUS_EVENT` (`isUnknownPiHostStatusEvent` refetches the list). Pairings and token lookups use plain `db` (`pi_host_pairings` has no policies); the Pi authenticates with `requirePiHostToken`. Every plan can link; scans use the org's normal limits.
- Control: with `MAULT_LINK_URL` in the Pi's `.env`, `run-api.sh` starts `dist/pi-link.js` (`src/pi-link-main.ts`) instead of the API: no Postgres or migrations, price sync skipped. The Pi pairs (code at `GET /pi-link/local` and in the log), stores its token in the Mault state dir (`pi-link.json`), switches `piScanApi()` to the remote API and keeps an outgoing command WebSocket (`/pi-link/device/commands`). Members drive it through `/pi-hosts/:guid/scan-session`, which sets `active_scan_user_id` only when no scan is running and restores it if the start fails; the Pi clears it with `ended` or a first `state` with `sessionActive: false`. Local `/scan-session` and relayed commands share `runPiScanAction`.
- `pi-link-main.ts` must never import `db`, `auth` or app routes (`pi-link-runtime.test.ts` walks its imports): pass DB-backed facts in from the full server (e.g. `startPiUpdate(activeScanSessions)`). `piScanApi()` has no default; `index.ts` sets `localPiScanApi`.
- Hosting choice: `.env` `MAULT_HOSTING=hosted|self` (written by `install-mode.py`, hosted also writes `MAULT_LINK_URL`, defaulting to the bundle's `release.json` `linkUrl`: dev builds link to dev.mault.xyz, and dev.mault.xyz offers the `pi-dev` image through shared `piSetupImageUrl`). Existing installs (`setup-complete` marker or `--migrate-from`) default to self and are never switched implicitly; SD image first boot reads `hosting=` via root `boot-config.py --print-hosting` (missing means hosted). Hosted setup disables Postgres and the price timer but keeps both installed; switch with `sudo mault hosting`.
- In the apps: hosted-only settings section `raspberry-pis` (web `features/raspberry-pis`, Expo `settings/raspberry-pis` + `raspberry-pi-link` sheet). Live state comes only from the relay's `PI_HOST_STATUS_EVENT` (listed in `ORG_EVENTS_WITHOUT_DATA_CHANGES`, or every Pi state push flushes org read caches) and `GET /pi-hosts` merges it in memory: never poll. Control rules live in shared `piHostScanControls`.
- Camera: viewers open `/pi-hosts/:guid/camera` (WebSocket, `?token=&orgId=`); the relay asks the Pi for frames only while someone watches, and the Pi sends sharp-downscaled JPEGs as base64 over the command socket. Sorter: the Pi registers its sorter as a sorter-link device (`POST /pi-link/device/sorter-link`) and bridges relay lines to the port (`sorter-bridge.ts`), so calibration uses the ordinary cloud transport; the bridge claims the port only on use, releases it before a scan starts and answers `busy` during scans.
- Safety: `/api/pi-link/local` (pairing code) answers only addresses on the board's own networks (private ranges or an interface's prefix, so public IPv6 LANs work), checked by the API from nginx's `X-Real-IP` (`local-network.ts`); a Pi is bound to the first sorter id it registers (`pi_hosts.sorter_hardware_id`, reset by re-linking); scan starts are serialized per Pi (`beginPiHostScanStart`); the relay releases a Pi's host-held collection lock when it returns without a session or stays offline 10 minutes; camera viewers are closed every 10 minutes with `PI_HOST_CAMERA_CLOSE_REFRESH` so they re-authenticate; frames are dropped, never queued, when a socket is backed up; every WebSocket route shares `WEBSOCKET_MAX_MESSAGE_BYTES`.
- Linked Pis on Sorters and Machines (flag `sorterHub`): desktop `/app/sorters` shows a tile per linked Pi (`useSorterOverview`, which hides the Pi's bound sorter from the offline devices), and mobile web and Expo Machines list every linked Pi through shared `machinesPageEntries` (idle Pis send no machine status, so entries come from `PiHostSummary` joined by `linkedPiMachineId`; `?machine=` opens one). Both carry the run controls and Start a run (`POST /pi-hosts/:guid/scan-session`, Expo `raspberry-pi-run` sheet). The relay publishes a linked Pi's machine status when `sorterHub` or `linkedPiDevices` is on for the org (`isStaff: false`, so roll it out by organization). Status keys come from shared `raspberryPiHubStatus`.
- Capabilities: the Pi announces what it supports in a `hello` message (`PI_LINK_DEVICE_CAPABILITIES`), listed on `PiHostSummary.capabilities` only while `linkedPiCameraCalibration` is on. A route needing a newer Pi checks the capability and answers 409 `updateRequired`: an old Pi drops unknown commands, so never wait out the 120 s command timeout.
- Camera calibration (flag `linkedPiCameraCalibration`): Calibrate > Camera claims the linked Pi's camera through `claimLinkedPiCalibrationCamera`; the viewer socket asks for `quality=calibration` (full-size frames within `PI_LINK_CAMERA_CALIBRATION_FRAME_MAX_BYTES`, 4 per second, from the chosen `cameraId`), and camera list, health, focus and zoom go to the Pi's helper as the `camera` command through `/pi-hosts/:guid/camera-helper/*` (10 s timeout, refused while scanning).
- Local calibration (flag `linkedPiLocalCalibration`): `routes/pi-link/local-calibration.ts` serves the calibrate pages' API to the Pi's own page without sign-in, behind `requireLocalNetworkClient` (LAN address, a local `Host` against DNS rebinding, same-origin `Origin` on writes and WebSockets). It forwards to `/pi-link/device/calibration/*` with the Pi token, which never reaches the browser; mault.xyz runs those as `pi_hosts.paired_by` for RLS, audits them as actor `piHost`, allows only `PI_LINK_CALIBRATION_DEVICE_ROUTES` on the Pi's bound sorter and only `PI_LINK_CALIBRATION_DEVICE_EDIT_FIELDS` in device edits, and refuses writes while a scan runs. A local sorter socket takes the port from the cloud bridge and is closed when a scan starts. `lib/public-api/rate-limit.ts` is used by the linked runtime, so its constants live in `constants/rate-limit.ts`, away from `db`.

Camera:

- The camera helper (`scripts/pi/camera-ctl.py`, `127.0.0.1:8765`) is exposed only through the authenticated `/api/pi-camera`; the web server must not proxy to it directly. Frames are re-encoded to JFIF.
- Pi browser previews request the next JPEG publication (`frame?fresh=1`) with a deadline covering auth, response headers and body; failed frames retry independently of host scanning.
- Desktop Pi MJPEG relays are acquired only while calibration, overview or picture-in-picture consumers claim them; releasing a relay never stops the host camera or scan.
- Camera calibration previews never persist: Discard/unmount restores the saved camera and focus; await restoration before leaving.
- UVC focus readback can lie: force manual writes through an adjacent value and reapply after a startup settle.
- Exposure and white balance locks (flag `cameraExposureLock`, desktop web) apply and persist at once like zoom, outside the camera draft: browser webcams per device in localStorage, Pi cameras in the helper's state file (`POST image-control`), restored at camera start so headless scans keep them.
- The camera helper stops ffmpeg after `IDLE_STOP_AFTER_S` with no requests or open streams and restarts it on the next request (a few seconds with focus restore and warmup), so callers on the Pi wait at least `PI_CAMERA_FRAME_TIMEOUT_MS` for a frame.

Install, updates and privileges:

- The API listens on loopback; remote clients go through nginx (`scripts/pi/nginx-mault.conf`).
- Installs are prebuilt release bundles (`scripts/pi/build-bundle.sh`, `pi-release.yml`), never a git checkout or on-device build. Releases unpack to `/opt/mault/releases/<version>` with `current` pointing at the running one; a release is never modified in place. Mutable state lives in `/var/lib/mault`.
- Services are systemd user units of `mault-service`, rendered through `scripts/pi/install-services.mjs`; never copy the templates directly.
- Root only runs root-owned code: `/opt/mault` is root-owned and read-only to the service; root state lives in `/var/lib/mault-system`; root never writes, chowns or executes anything under `/var/lib/mault`. Root helpers are copied into `/usr/local/lib/mault`, never symlinked into a release, and release code runs as root only after `trusted-tree.py` passes. Root scripts pin `PATH` and call Python with `-I`.
- The API triggers updates only by dropping an empty file in `/var/lib/mault-system/requests/`; root `mault-update.path` does the rest. Updates refuse active scans, motion, sorter connections and sync jobs.
- Host update availability offers the manifest version whenever it differs (never only when higher), so rollbacks move boards back.
- Images get login, SSH, Wi-Fi and a setup code from boot-partition `mault-config.txt` (`boot-config.py`); it applies Wi-Fi only while `wifi_password` is filled in, because applied passwords are erased. A board with no network after boot opens the `Mault-Setup-XXXX` hotspot (`setup-hotspot.py`, page reached through nginx only on 10.42.0.1). A newly linked Pi requests an update and downloads its scan models at once. OS patching is `unattended-upgrades`, never auto-rebooting.

## Features

### Feature flags

- Every new user-facing feature ships behind a flag and is released from the admin Feature flags page (admin only, desktop web), never by the deploy itself: merge and deploy with the flag off, then roll out off -> staff -> chosen organizations -> everyone.
- A flag is a key in shared `FEATURE_FLAG_KEYS` plus its name and description in web `admin:featureFlags.flags.<key>` (all locales). Unknown or unsaved flags are off.
- Server checks go through `isFeatureEnabled(key, { orgId, isStaff })` (`lib/feature-flags.ts`, settings in `platform_feature_flags`, plain `db`, cached per process and refreshed with the plan config and on save). API-key routes pass `isStaff: false`.
- Clients read resolved flags from the billing response (`featureFlags`): web `useFeatureFlag`, Expo `billing.data.featureFlags`. A flag is combined with its plan feature, never a replacement for it (`useMarketplaceListingsEnabled`).
- Gate entry points, writes and extra response data; flag-off responses omit the feature's fields so old and new clients behave the same. Migrations still deploy with the code, so they must be safe with the flag off.
- Once a flag has been on for everyone for a release, delete the key and its checks.
- CLI installs switch every flag on for everyone unless the person picks some off (`scripts/feature-flags.ts`, checklist names from web `locales/en/admin.json`); `mault update` switches on flags with no stored row, so a new flag reaches CLI installs on their next update.

### Presets

- The UI calls a `bin_sets` row a "preset", never a "set". Presets carry only their game's `guid`, `key` and `name`: read field definitions from the collection's game or `/games`.
- Alphabet sort passes come from shared `planAlphabetPasses`.
- Multi-stage presets are `preset_workflows` with ordered steps referencing ordinary presets; activating a preset directly deactivates the game's workflows.
- RI order presets (`is_order_sort_mode`, flag `orderSort`) store the imported TCGplayer RI on `bin_sets.order_sort`; each line's game comes from its set name in `tcgplayer_products` (unknown sets take the previous line's game). They are sort-only, match scans to lines by name, then number, then set name in shared `order-sort.ts`, and count a pass's progress only from bin contents scanned after `order_sort_step_started_at`, so every surface keeps bin contents through `tracksScanBinContents`.

### Share links and public pages

- Collection (`/watch`) and storage location (`/shared/storage`) share links are HS256 JWTs (`lib/share-tokens.ts`), each a `share_links` row whose guid is the `jti`. Revoke via the row or by bumping `monitor_link_version`/`share_link_version`. Tokens are signed deterministically from the row, so lists re-sign instead of storing tokens.
- Public share links (`share_links.is_public`, flag `publicShareLinks`, request `isPublic`; missing means private, so store app versions keep creating private links) open at `/watch/<link guid>` or `/shared/storage/<link guid>` with no token: pages without `?t=` resolve the link through `GET /public/share-link?guid=` (`findPublicShareLinkTarget`, live rows only, so revoking or expiry ends it) and keep the token in memory; previews and `GET /public/short-link` (signed path for store apps) resolve them the same way. Private links keep the signed `?t=` URL.
- Editing a link (flag `shareLinkEditing`, `PUT /share-links/:guid`) changes only its label, short domain and visibility or contact settings, never its type, expiry or `is_public`. For a token with a `jti` those settings come from its `share_links` row (`findActiveShareLinkSettings`), never the token's claims, so links already sent follow the edit; an edit closes open guest streams like a revoke.
- Missing claims mean defaults: `prices` shown, `stats` shown (flag `shareLinkStatsVisibility`, collection links only; hidden stats leave only `totalCount` in the summary, through `statsForShareLink`), `purpose` `view`, `contact` required, `account` not required.
- When prices are off, every public read and guest SSE goes through `pricesForShareLink`; never hide prices only in the UI.
- Lengths are admin platform settings enforced at verify time from `iat`, so shortening cuts live links; requested day counts are clamped, not rejected.
- Card share links (`/shared/card/<scan guid>`) never expire and are keyed by `collection_card_id` (survives the re-sort guid rewrite).
- Shop catalogs (`businessTools`) are never-expiring links reset via `shop_catalogs.share_link_version`; `is_public` catalogs open without a token. Prices follow `shows_prices`, not a claim.
- Public card browsing (catalogs, watch, shared storage) is one page (`PublicCardBrowser`) over `createPublicCardBrowseRoute`: a link only resolves a `PublicCardBrowseScope`, never per-link card queries. It always shows one game at a time (the first one unless `?game=` names another), picked beside the search in the header, never an all-games view; switching games drops set, rarity, color and foil type filters, since their keys collide across games.
- Share pages: nginx serves `share.html` with SSI from `/public/share-preview<path>`; set `SHARE_PREVIEW_API_URL` when `/api` routes straight to the API or previews silently fall back.
- OG images (`lib/open-graph-image.ts`, sharp): text is Figtree outlines via `opentype.js` (no system fonts), overflowing stats are dropped, card art only from `ALLOWED_IMAGE_HOSTS`. robots.txt keeps `Allow: /api/public/og-image/`.

### Short links

- Optional `shortener` package, on only with API `SHORT_LINK_BASE_URL`; otherwise calls are no-ops, but `short_code` is still stamped on every row.
- The API registers signed long paths (`lib/shortener-client.ts`) in the same transaction and re-registers live links at startup.
- Clients share only through shared `buildShareLinkUrl`/`buildShopCatalogLinkUrl`.
- `SHORT_LINK_BASE_URL` is a comma-separated list (`getShortLinkBaseUrls`); every code works on every domain, so a domain only decides which URL is shown. `shortLinkUrlFor` takes the row's `short_domain` (null follows the default), then the admin default for its use (`share`, `catalog`, `trade`, App settings), then the first domain (labels and profiles always use that one). Never hardcode a domain. Clients get the list from billing `shortLinkDomains`, only with flag `shortLinkDomainChoice` on and more than one domain.
- Custom short links (`is_custom`, staff, web-only) are never touched by app registration (`WHERE NOT is_custom`) and never returned by `GET /public/short-link`.
- `/s/` stays out of the PWA navigate fallback.
- Org profile handles are shortener codes (`code` = handle, target `/@handle`), registered only while published. Claiming one checks the shortener and custom links first; custom links refuse handles.

### Org profiles

- One `org_profiles` row per org (every plan), public at `/@handle`; unpublishing hides it (no soft delete). Showcased cards are stored as `collection_card_id`s in owner order and served through `orgProfileScope` (`ordersByCollectionCardIds`).
- `PUT /org-profile` answers 200 with an `errorCode`, never 403; owner/admin only via `canManageOrgSettings`.
- Org domains (flag `orgDomains`, hosted; subdomains on every plan, custom domains need `businessTools`, checked on add and when a custom-domain host resolves) never need a profile: `<subdomain>.ORG_DOMAINS_ROOT_HOSTNAME` (`org_settings.subdomain`, unique and separate from the handle: picked from the org name by `ensureOrgSubdomain` when the org is created (the `POST /devices` every client sends right after creating one), when Domains loads or a profile is saved; `pnpm --filter @magic-vault/server assign-org-subdomains` (`--dry-run` counts) fills in existing orgs, renamed through `PUT /org-domains/subdomain`) plus up to `ORG_CUSTOM_DOMAINS_MAX` custom domains per org (`org_custom_domains`, Cloudflare for SaaS through `lib/cloudflare-custom-hostnames.ts`), each a CNAME to the org's own subdomain, built from the current subdomain at read time (`@` for root domains). The root may be its own domain: the app host (API `WEB_URL`, web `VITE_ORG_DOMAINS_APP_HOSTNAME`, default the root) and its subdomains are never storefronts (shared `isOrgStorefrontHostname`). The web picks `storefrontRoutes` by hostname (`IS_ORG_STOREFRONT_HOST`; the app never runs there) and nginx's `$org_storefront_host` map (from `web-env.sh`) serves `/` as `share.html`. Hosts resolve only for orgs the flag is on for (staff rollout shows nothing publicly); status refreshes only on Check again, never on a timer. Managed on the Organization settings page (`/org-domains`).
- Once an org's subdomain is live (`loadOrgPublicOrigin`), its public links (share and trade links, card links, shop catalogs, profile) still go out as shortener URLs (`orgPublicLinkUrl`), but their short codes are registered with a `targetOrigin` of its oldest active custom domain (when `businessTools` allows custom domains), else the subdomain (`orgPublicSiteHostname`), so the shortener redirects there; the full domain URL is returned only when the shortener is off. Domain changes re-register the org's links (`syncOrgShortLinksInBackground`, skipped while the origin is unchanged); plan or flag changes are picked up at the next API startup. The owner may pick one public catalog for the domain root (`org_settings.domain_shop_catalog_id`, `PUT /org-domains/storefront-catalog`): its links become the bare domain and the profile moves to `/@handle` there. Without a live public catalog the root shows the published profile, else a coming soon page (`OrgStorefrontHost.handle` null). Storefront hosts serve every public link page (`publicLinkPageRoutes`); `createPublicCardBrowseRoute` refuses another org's scope on a storefront host (`isOutsideRequestStorefront`, from `X-Forwarded-Host`/`Host`, so the dev proxy sets `xfwd`).

- Shop domain sign-in (flag `storefrontSignIn`, checked for the shop's org): Neon only accepts the app host, so a storefront signs in through the app's `STOREFRONT_SIGN_IN_PATH` page, which (after a one-time confirm per origin) gets a 60 s single-use code from `POST /storefront-auth/codes` bound to the exact storefront origin and a PKCE challenge, and sends it back in the URL fragment; the storefront swaps it at `/public/storefront-auth/sessions` for a one-hour HS256 customer token (`lib/storefront-auth.ts`, key derived from `IMPERSONATION_SECRET`, audience the hostname). That token is accepted only through `customerTokenVerifier` (public trade offer and reservation creation), never by `requireAuth`; storefront pages read it through `getAuthSession`/`useAuthSession`, so a storefront page never calls a `requireAuth` route (a 401 there clears its session).
### Looking for list

- One list per org (flag `lookingForList`, every plan) with no card limit: rows in `looking_for_cards` (`game_key`, `lang`, `card_id`, `position`, `most_wanted_rank` 1 to `LOOKING_FOR_MOST_WANTED_MAX`), all SQL in `lib/looking-for-list-store.ts`. `org_settings.looking_for_cards` is only what migration 0311 copied from; nothing reads it.
- Changes are small requests (`POST /looking-for-list/cards`, `/cards/removals`, `PUT /most-wanted`; owner/admin, 200 with an `errorCode`, never 403), never a whole list. `POST /looking-for-list/csv-import{,/preview}` (web `/app/looking-for/import`, Expo `looking-for-import`, both reading typed lists and CSVs through shared `parseLookingForImport`) matches rows with the collection importer's `resolveCollectionCsvRows`, one game per import, ignoring quantities. Removed cards are sent back with their `position`, `addedAt` and `mostWantedRank` for Undo. `GET`/`PUT /looking-for-list` stay for store apps and flag-off clients: they only see and replace the first `LOOKING_FOR_CARDS_MAX` cards (most wanted first) and never touch the rest.
- Flag `lookingForPage` adds the Library page (web `/app/looking-for`, Expo Library tab) and the public board (most wanted as large cards, the rest a searchable, paged list). `GET /looking-for/overview` answers `usesFullList: false` while it is off for the org (staff rollout alone shows nothing publicly), and clients then read the old `/looking-for` list.
- Guests read it only on trade links (`.../trade-offers/looking-for`) and shop catalogs (`/public/shop-catalog/looking-for`), never with prices. Cards are `TradeOfferCardOption`s, so a guest adds one straight to an offer; on web the offered cards live in `TradeOfferProvider`.
- Owner trade screens (web `TradeLookingForUpdate`, Expo the same) match received cards to the list by exact printing through `POST /looking-for-list/matches` and only ever remove them on the owner's press (with Undo), never automatically.

### Trades

- Catalog trade offers (flag `catalogTradeOffers`, checked for the catalog's org, `shop_catalogs.accepts_trade_offers`): the trade link routes are also mounted under `/public/shop-catalog`, offers save `link_kind` `catalog` with `shop_catalog_id`, wanted cards are validated through the catalog's `PublicCardBrowseScope` (`findPublicCardRowIds`) plus the usual hold filters, and kiosk catalogs never take offers.
- Offers only on trade links and catalogs. The guest is `X-Guest-Key` (stored hashed); wanted cards are snapshotted at send. Optional bearer via `optionalVerifiedUserId` (invalid means anonymous, never 401).
- A row made while signed in (`guest_user_id` set) belongs to that account, not the browser: public link lists and guest cancels go through `ownedByGuestSql`, so the guest key alone only reaches anonymous rows. The guest key still drives per-guest limits and blocks.
- Guest moderation (flag `guestModeration`, App Store guideline 1.2): owners report or block the sender of a link trade offer or reservation request (`lib/guest-moderation.ts`). Blocks live in `blocked_guests` (guest key hash or user id) and are enforced on every public offer or reservation create regardless of the flag (409, never 403). Reports snapshot the guest into platform table `content_reports` (plain `db`, no policies) because closed offers are hard-deleted; staff resolve them on the admin Reports page (web; Expo and mobile web with flag `mobileStaffTools`).
- Cross-org customer reads (`/trade-offers/outgoing`, `/card-reservations/mine`) use plain `db` filtered by the verified user id, guest-visible fields only, never prices.
- Declined offers alert signed-in senders in the bell (flag `tradeDeclineAlerts`, checked for the offer's org): `hasUnseenDecline` on the outgoing list until `trade_offers.decline_alert_seen_at` is set by opening the sent offer, dismissing it, or the sender declining a counter themselves.
- Offers end `accepted`/`declined` (no soft delete). Accepting removes wanted cards via `removeTradeOfferWantedCards` (immediately, or deferred to a pick list with `removeWantedCardsWhenPicked`). With flag `tradePicks` the deferred case creates an ordinary pick instead (`lib/trade-offer-picks.ts`, `trade_offers.fulfilment_order_id`, channel `trade`, line prices from the trade value), and completing it records `sold_through` `trade`; trades already holding `remaining_pick_scan_ids` keep the old pick list endpoints.
- Cash counts in `offeredValue` only while its currency still matches the price source.
- Counter offers (flag `tradeCounterOffers`; phones also need `mobileShopTools`, shared `canCreateTradeOfferCounters`; drafts and request building live in shared `trade-offer-counters.ts`): only pending offers from signed-in senders, one round. The counter lives in `trade_offers.counter_*` while `status` stays `pending` (old store apps keep working), and the owner accept route refuses a countered offer. The sender answers through `/trade-offers/outgoing/:guid/{accept,decline}-counter` (plain `db`, filtered by `guest_user_id`); accepting copies the counter terms over the offer and runs the pick or removal choice stored when countering, audited as the owner who countered.
- Owner review logic lives in shared `trade-offer-review.ts`; in-person trades in `lib/in-person-trades.ts` share `inPersonTradeBalance` between web and Expo.
- The Expo scan tab is the only QR reader (`useScannerQrWatcher`), active only while the camera is open and not mid-scan.

### Business tools

- `/business` routes go through `businessQuery`; permission failures return 200 with `success: false`, never 403.
- Every path that inserts `collection_cards` stamps `intake_lot_id` via `findOpenIntakeLotId`. Cards in open or cancelled lots aren't inventory (`inventoryCardSql`).
- Write costs through `updateAcquisitionCosts`. Fulfilling an order hard-deletes its cards and writes permanent `card_sales`.
- Pick progress is server state (`POST /business/orders/picked-cards` for several picks at once; store apps keep `PUT /business/orders/:guid/picked`). Clients trust the optimistic tick and refetch only on failure; pick-only routes send `orders_changed` with `onlyPickProgress` and no reservations event.
- Sales channels (flag `salesChannels`): `fulfilment_orders.sales_channel` (shared `SALES_CHANNEL_KEYS`) says where a pick was sold, separate from `source` (the import format). Clients require it on create while the flag is on; the server never does (store apps omit it) and falls back to `salesChannelForOrderSource`. Mana Pool imports and reservation pickups set it themselves. The overview mix reads `card_sales` joined to the pick by `order_id`.
- Order lines need a name or a `tcgplayerProductId`/`cardmarketProductId`. A line with an ID is allocated only from owned cards whose adapter `productIdSql` matches (never by name); empty names fill from the matched card, then `tcgplayer_products`/`cardmarket_products`, then an ID label.
- Cards allocated to open picks, still owed to accepted trades (`remaining_pick_scan_ids`) or held by reservations are hidden from trade links, trade offers and pick allocation (`notHeldForPickingSql`, `notHeldByCardReservationsSql`); view links still show them. Allocation and trade accepts take `lockOrgCardHolds` first, and accepting refuses wanted cards held since the offer was sent.
- Card reservations (`lib/card-reservations.ts`): one queue per `collection_card_id`, a single `ready` holder. Nothing runs on a timer: every read and write first settles lapsed holds (`settleCardReservations`) under a per-org advisory lock. Fulfilling a pick never sells a reserved card; the sale is recorded at pickup.
- Kiosk catalogs (`shop_catalogs.is_kiosk`, flag `kioskCatalogs`, checked for the catalog's org): the server ignores the bearer and the guest key header, giving each reservation a random one-time guest key, so kiosk reservations are anonymous, never listed back and never guest-cancellable, and skip the anonymous per-org caps. The web page hides account controls and stores nothing (no remembered details, cart kept in memory, `autoComplete="off"`).
- Customer lists stay live via `lib/customer-stream.ts`, which sends `my_*_changed` only to customers whose own visible state changed.
- Mana Pool (flag `manapoolSync`, MTG only, owner/admin, needs `MANAPOOL_CLIENT_ID`/`MANAPOOL_CLIENT_SECRET` from a Mana Pool integrator app): linking is OAuth 2.0 with PKCE (API tokens are deprecated). The server starts it (`POST /manapool/authorizations`, state held in process for 10 minutes), Mana Pool returns to `/public/manapool/callback` (register exactly `<public API>/public/manapool/callback`), and the server swaps the code, stores the tokens in `manapool_connections` (plain `db`, never sent to clients) and redirects to web settings or `mault://manapool-callback`. Always store the newest refresh token. Nothing refreshes idle connections: a refresh token lapses 90 days after `tokens_refreshed_at`, so the link section shows that date (`linkExpiresAt`) and asks the seller to use the link before it. Settings only link and unlink: uploads run from the card selection bars (web collections and storage, Expo bulk sheet) and send the selected copies (`POST /manapool/uploads` with `scanIds`; without them, every Ready to list copy), and order imports run from the Picks page. An upload adds copies to the quantity Mana Pool already lists (never sets it) and resumes, never resends, after a token refresh. Remove from Mana Pool (same selection bars, `POST /manapool/removals`) lowers that quantity by the selected copies tagged Listed on Mana Pool (never `DELETE`, which zeroes stock Mault didn't send) and untags them; removing that tag by hand while linked runs the same removal first (`removeFromManapoolBeforeUntagging`), and a failed removal keeps the tag; uploads and removals share one per-org lock. With `orders:read`, linking registers an `order_created` webhook at `/public/manapool/webhooks/<order_webhook_key>` (HMAC-checked against the stored secret); each new sale becomes a `manapool` pick keyed by `fulfilment_orders.external_order_id`, unique on all rows (deleted ones included) so a sale is never imported twice, and `POST /manapool/order-imports` imports orders still to ship that the webhook missed. Every upload, order import (manual or webhook) and the Listed on Mana Pool tile's check compare copies tagged Listed on Mana Pool with Mana Pool's inventory (`lib/manapool/listing-check.ts`, same per-printing key as uploads) and untag the newest-listed surplus, clearing Ready to list too; copies held by open picks count as sold, so order imports run before the check. HTTP calls run between transactions. Unreleased marketplaces (registry `releaseFlag`) are hidden through `releasedMarketplaces`/`cardTagsFor(..., featureFlags)`.
- Marketplace sync (flag `marketplaceSync`, Settings > Marketplaces): each `MARKETPLACES` entry declares `integration` (how listing, price updates, order import and stock sync happen: `automatic`, `chromeExtension`, `fileImport`, `byHand`), and `org_marketplaces` stores per marketplace the "Keep stock in sync" switch plus `activities` (last success or failure per kind, written only through `recordMarketplaceActivity`). With the switch on, a listed copy that leaves inventory is queued in `marketplace_stock_removals` by the `collection_cards` delete trigger (snapshot, since the card is gone), and one held by a pick, accepted trade or reservation is queued and untagged by `queueHeldListedCopies` (never for the marketplace the pick was sold on). `scheduleMarketplaceStockSync` (debounced, never a timer) sends the queue through `MARKETPLACE_STOCK_REMOVERS` (Mana Pool lowers quantities); marketplaces without a remover get a checklist (web, Expo, and the Chrome extension through `/v1/marketplace-stock-removals`). A new marketplace is a registry row, an optional remover, link check (`MARKETPLACE_LINK_CHECKS`) and `recordMarketplaceActivity` calls in its integration. Picks created with an explicit marketplace `salesChannel` skip order refs already imported for it (`importedMarketplaceOrderRefs`), answering `guid: null` when every order was a repeat.
- Sorter alerts go through `raiseDeviceAlert`.
- Phone shop tools (flag `mobileShopTools`, mobile web and Expo): spot checks, counter offers, price labels and packing slips. Label sheets (templates, `layoutLabelSheetPages`, `priceLabelLayout`, Code 128) and `buildPackingSlips` live in `shared`: web renders SVG and prints the page; Expo builds self-contained HTML (mm units, escaped text) and prints a PDF from `printToFileAsync` through `features/business/lib/print-document.ts`, never `printAsync({ html })`.
- Phone selling tools (flag `mobileSellingTools`, mobile web and Expo; web `useSellingToolsEnabled` is always on at `md`+): bulk pick actions, pick file import, editing a pick, sort by order, pull sheet, buy receipt, sales export and custom dates, staff report, stock value chart, Pick all together and trades search. Pick import composition, CSV layouts, `buildPullSheetCsv` and `pickSortGroups` live in `shared`, never per app. Expo's hub lists sections that open their own page in `BUSINESS_PAGE_SECTIONS`; the staff report also needs `canViewActivity` and the `changeHistory` and `scanStats` data sections. Expo picks days through `DayField` (native date picker), never typed dates.
- Business activity is `logActivity(audit, ...)` (an `organization` entry in `audit_log`); a new action needs `ACTIVITY_ACTIONS`, `ACTIVITY_ACTION_KEYS` and translations.

### Discord bot

- Each guild maps to one org; every channel and rule target is validated against the linked guild, and mentions are limited to the requested roles.
- Scan notification images are rendered by the server (`lib/discord/scan-notification-image.ts`), not the bot.
- `discord_user_links` is server-only (plain `db`, filtered by the verified `userId`).
- Customer status DMs send only when `BOT_URL`/`BOT_API_SECRET` are set; each change is claimed once in SQL, only for changes after the switch was turned on.
- Welcome DMs go only to `DISCORD_WELCOME_GUILD_IDS`; the privileged `GuildMembers` intent is requested only when that list is set.

### Other hosted features

- Match validation is hosted-only (not mounted with `MAULT_HOSTING=self`).
- Stats sync: self-hosted instances push only daily scan counts to hosted (`/stats-sync`). Synced counts never enter `scan_stats` or platform stats; leaderboards include them only with `includeSelfHosted=true`.
- What's new merges shared `RELEASE_FEATURE_HIGHLIGHTS` with staff `feature_highlights` (`lib/feature-highlight-selection.ts`). Uploaded media is `storage:<key>`, presigned on read; videos stay under nginx's 32 MB limit. Highlight text is i18n keys, so search is on-device.

## Clients

### Web and Expo

- Web matches the Expo app's structure: `/app/home` is the post-login landing; Library holds collections, storage and trade offers.
- Forms: React Hook Form + Zod resolver, never `useState` per field. Schemas for forms both apps have live in `shared`; messages are `formValidationMessage(...)` keys, never literal English.
- Loading: screens never render an empty form or list; use a skeleton shaped like the loaded screen.
- Edits update caches first and roll back on failure.
- Phone scan and card tools (flag `mobileScanTools`, mobile web and Expo; marking also needs `scanCardMarking`): session stats and summary, bin levels, unmatched warning, quick add, after-export choices, CSV row fixing, previous/next card (`rememberListedCards`) and storage labels. Their logic lives in `shared` (`scan-session-recap.ts`, `quick-add-line.ts`, `bin-levels.ts`, `storage-label-sheets.ts`), never per app; Expo label sheets share `lib/label-html.ts`.
- Phone sorter tools (flag `mobileSorterTools`, mobile web and Expo; Expo only unless noted): sort test, check-first order and sorting passes (both), the All sorters overview (both, shared `machinesOverview`; Resume all skips sorters needing attention and Pis holding a card), calibration history and files, and control cards (`control-cards`, built from shared `control-cards.ts` and printed as HTML). Expo calibration pages edit `useCalibrationTarget`, never `useSorter().device`: it is the connected sorter or a saved one opened offline. A target bound to a linked Pi (also flag `linkedPiCameraCalibration`) uses that Pi's camera: zoom saves at once, focus is a draft restored on discard or leaving.
- Phone account tools (flag `mobileAccountTools`, mobile web and Expo): CSV export templates (also `customCsvExports`; form logic in shared `csv-export-template-form.ts`) and New organization in the switcher. Expo only, because mobile web already has them: email verification (Neon), dismissing notices in the bell, and with local auth the invite link, activity log and personal API keys.
- Phone staff tools (flag `mobileStaffTools`, mobile web and Expo): guest reports and app settings. Expo only, because mobile web already has them: organizations, active scan sessions, game search, import and export. App settings and games file logic live in shared `app-settings-form.ts` and `games-transfer.ts`.
- Phone camera tools (flag `mobileCameraTools`, mobile web and Expo): zoom and focus apply and persist at once. Expo keeps them per camera on the phone (`useCameraTuning`, one store shared by the scan tab, desktop camera, printing check and scan region editor, which must all show the same picture); batch scan stays automatic. Exposure can't be locked on Android through VisionCamera, so the app has no exposure lock and no LED foil check. Printing check scoring is shared `printingMatchScore`.
- An Expo sorter card that arrives while the previous one is still being identified (early routing) is held in `arrivedWhileCapturingRef` and captured when that scan ends, never in parallel.
- Phone catch-up tools (flag `mobileCatchUp`, Expo only, mobile web already has them): empty into storage (`collection-empty`), buy card review (`?intake=` on `review-grid` and `card/[scanId]`), Ready to complete picks and the resumable pick batch (per org in the key-value store).
- Card deletion has no undo: web `deleteCards` and Expo `useCardDeletion` hide the cards in caches, delete at once (bulk shows a progress toast) and restore them on failure. Bulk deletions confirm first (web in the calling dialog, Expo inside `useCardDeletion`); single cards don't.
- Card art: web `CardImage`, Expo `CardArt`/`CardThumbnail`; never a bare `img`/`Image`. Scan photos are stored square (the dewarped card squeezed to 448x448), so every scan photo renders through `ScanPhoto` (web `components/scan-photo.tsx`, Expo `components/cards/scan-photo.tsx`), which stretches it back to the card's aspect ratio.
- Numbers use tabular figures by default. Counts and money in tight spots go through shared `formatCompactNumber`/`formatCompactPriceInCurrency`, never `notation: "compact"` (German has no short thousands).
- Global search ranking lives in shared `global-search.ts`; catalog results load one query per game.
- Shared components: page headers `PageHeader`; view switches web `ViewTabs`, Expo `TabStrip`; toggles in forms web `ResponsiveSegmented`, Expo `SegmentedControl`.

### Web

Structure and loading:

- Feature-first: `features/<name>/{api,components,lib}`; cross-feature code in top-level `components/`, `hooks/`, `lib/`. API calls through `lib/api/client.ts` or `features/*/api/`.
- Route components use `lazyRoute`; links never preload route chunks. The service worker registers from the app layout, never `main.tsx`.
- The service worker never answers page navigations from the precache (`navigateFallback: null`, `directoryIndex: null`, no HTML but `index.html` precached): pages go network-first, or iOS users stay on the old build after deploys.
- Only `common` i18n loads at startup; a route using a namespace in `ROUTE_LOADED_NAMESPACES` wraps its loader in `withNamespaces()`.
- First paint on `/app/home`: queries Home doesn't show wait for `useSecondaryRequestsEnabled()`.
- `/overview` and `/overview/widgets` never poll.
- Public marketing pages render outside the app's `QueryClientProvider`. Runtime `VITE_MARKETING_PAGES=false` (CLI installs, off by default there; unset keeps them) hides them: `/` opens the app, the other marketing paths redirect to the same path on mault.xyz (`HostedMarketingPageRedirect`), legal pages stay, and the prerender guard script clears their static HTML before it shows.
- `VITE_*` config is runtime: read it through `runtimeEnv()`, never `import.meta.env.VITE_*`.
- Code loaded by `vite.config.ts` imports `shared` by relative path, never `@magic-vault/shared` (`ERR_MODULE_NOT_FOUND`). Type-only imports are fine.
- `shared`'s `sideEffects` lists only `schemas/public-api.schema.ts`; a new shared module with import-time effects must be added.

Behaviour:

- Nothing auto-saves: settings edit a draft saved through the page's single `SaveBar` with `UnsavedChangesGuard`. Draft forms take server data via `values` with `resetOptions: { keepDirtyValues: true }`; Discard passes `DISCARD_RESET_OPTIONS`.
- Admin pages are `ADMIN_SECTIONS` entries with a `group` and an `introKey` (`admin:sectionIntros`), their sections in `SettingsGroupCard`; the Expo admin menu uses the same groups.
- Settings sub-pages use `SETTINGS_PATHS`, `SettingsSection` panels and a `settings:sectionIntros` entry; moving a panel means updating `CALIBRATION_TOUR_STEPS`.
- Hotkeys only through `useHotkeys`, declared in `HOTKEYS`. Toasts only through the root `Toaster`.
- Sorters page (flag `sortersPage`): every sorter type (browser station, linked Pi) renders through `StationOverviewCard`; tiles are ordered by `SORTER_TILE_PRIORITY` (needs you, sorting, paused, ready) and unconnected sorters go to `OfflineSorterList`. Machines (mobile web, Expo) orders through shared `machinesPageEntriesNeedingYouFirst` only when its set of machines changes, so the pager never jumps under a swipe. "What to do" text per attention kind is `scanner:stations.attention.howToFix` (Expo `machines.attention.howToFix`).
- Buy and sell > Pricing on desktop web with flag `pricingPipeline` (people who can manage business settings) is `PricingWorkspace`: a rail (Review, Sell price rules, Setup; `?view=`, `?rule=`, old `?tab=` links still open the matching view), the chosen view in the middle and Test a card beside it. Rules are edited in place in the page's one draft: write them with `setValue("sell.rules", ...)`, never register fields below `sell.rules`, and keep half-finished rules out of the draft (`useSellRuleDrafts`). Test cards and the count of prices a draft changes come from `POST /business/pricing-pipeline` through the same code as a reprice (`pricingPipelineExample`, `repricedSellRule`), never a second pricing implementation in the client; the whole-inventory count runs only while the draft has unsaved changes. Without the flag, for members who can't manage the settings and below `md` the page keeps its tabs (`PricingTabSections`), like the Expo app; with flag `mobilePricing` phones edit, order and test rules there and review held prices on their own page (web `usePhonePricing`, Expo `useMobilePricing`), sharing form logic in shared `pricing-rule-form.ts`. A new pricing setting joins a workspace view and the tabs.
- Global search is a command palette (`GlobalSearchCommand`, opened through `openGlobalSearch()`), not a page.
- Card actions belong in `useCardActions`. Bulk-selectable items spread `modifierClickSelectHandlers` (Ctrl/Cmd-click toggles selection).
- Every `ui/dialog` `Dialog` is a vaul drawer below `md`: a dialog containing a combobox or popover passes `drawerOnMobile={false}`.
- `DrawerContent` and `DialogContent` fit themselves above the on-screen keyboard (`useKeyboardAwareOverlay`, from `visualViewport`, since `dvh`/`vh` ignore the keyboard). A popup portaled into a drawer adds no keyboard inset of its own, and a drawer with a fixed height sets a `data-keyboard-open:h-*` too.
- The app stream (`lib/app-stream.tsx`) is one shared EventSource: subscribe with `addEventListener`, never `onerror`/`onopen`.
- localStorage access can throw: always guard it.
- A new tour or first-run prompt's "seen" key also goes in tutorials `TUTORIAL_PRESEEDED_LOCAL_STORAGE`.

### Web UI style

- **Density:** desktop is denser than phones: new layouts add an `md:` step instead of desktop-sized spacing.
- **Text:** `text-sm` body, `text-control` for controls and dialog bodies, `text-xs` secondary, `text-2xs` captions; no `text-[Npx]`, no per-component `max-md:text-*`. Secondary text is `text-foreground/70`; `text-muted-foreground` only in `components/ui` primitives and placeholders.
- **Status colors:** only from theme tokens; raw palette colors are for data only. Fix tokens rather than hand-patching dark-mode text. Never add `dark:text-sidebar-primary` to `text-primary`.
- **Borders:** `--border` for structural lines (never `border-foreground/N` tints); `--input` only for control boundaries. Translucent control fills are `bg-border/N`, never `bg-input/N`.
- **Fills** must read on the gray canvas and white cards: `bg-foreground/6` for secondary, ghost hover, segmented tracks and inset wells; `bg-muted` only for image placeholders.
- **Surfaces:** cards are borderless `bg-card rounded-card` on the gray canvas; floating surfaces `shadow-popover ring-1 ring-border`; selected rows use the `selected` button variant. `ui/table` `Table` draws its own frame: never wrap it in another card.
- **Radius:** `rounded-card` cards and panels, `rounded-xl` overlays, `rounded-lg` other containers and controls, `rounded-md` menu items, `rounded-sm` tiny bits and status badges, `rounded-full` avatars; never plain `rounded`.
- **Buttons:** heights from the primitives' sizes, never `h-*`/`text-*` classes; `sm`/`xs` only inside inputs. Side-by-side buttons sit `gap-1.5` apart. Icons in shadcn primitives take no `size-*` class.
- **Components:** in-page notes `Callout`, full-width bars `AlertBanner`, empty lists `EmptyState`, sliders `SliderField`, progress `ui/progress`, icon wells `IconBadge`. Spinners only for in-progress actions. Foil badges use `FOIL_GRADIENT_CLASS`.
- **Marketing bands:** public marketing sections are full-width bands toned through `MARKETING_BAND_TONE_CLASSES` (`plain` or `purple`, alternating); `brand-purple` appears only as a whole band. The store images' yellow stays out of the website.
- **Shell gradient** (`SHELL_GRADIENT_CLASS`) stays at `primary/10` or below in light mode so `text-foreground/70` keeps 4.5:1.
- **Layout gotcha:** an `overflow-hidden` child of a height-capped flex column needs `shrink-0`. Card grids use `@container` and `content-visibility`, which clip and capture `fixed` children: anything floating over a tile renders in a portal (`CardHoverActions`).
- **Motion:** short `animate-in` for new content only, with `motion-reduce:animate-none`. No route transitions.

### Mobile app (`packages/mobile`)

Product rules:

- Hand-scan first: the app scans into a phone-local target and never calls `set-active`.
- Queued scan saves carry the `userId` that made them and replay only while that account is signed in; a replayed save's 403 never signs out.
- Sorters connect over BLE or the Wi-Fi relay, never USB. Android needs `ensureBlePermissions` first.
- The app creates accounts (sign-up screen and social sign-in), so the App Store requires in-app deletion: Delete account (flag `accountDeletion`, hosted only, needs `NEON_API_KEY`/`NEON_PROJECT_ID`/`NEON_BRANCH_ID`) must stay reachable from Account on the app and the web. Clients first confirm a linked password by signing in again (else a session under a day old, else sign in again: shared `accountDeletionReauthentication`), then delete or leave each organization from `GET /me/account-deletion`, then `DELETE /me/account` removes app rows and the Neon Auth user through Neon's management API. Neon Auth's `/delete-user` endpoint isn't supported.
- A signed-in user with no organization creates one from Home (`organization-new`); the sign-in screen never links to web sign-up.
- App copy and server messages the app can show never say "upgrade" or point at the web to buy or manage a plan (App Store 3.1.1): say what the plan includes, at most "Higher plans include more".
- Admin is native for staff; hardware, developer, feature flags, queues, short links and impersonation stay web-only.
- Push notifications (flag `pushNotifications`, Expo only, no web push): devices in `push_devices` (user RLS, token primary key) behind `/me/push-devices{,/current,/unregister}`, token always in the body. Every push goes through server `lib/push-notifications/notify.ts` after the event's transaction commits; recipients are checked at send time; text is server-side `PUSH_NOTIFICATION_MESSAGES` (en/de/fr). App sign-out goes through `signOutAndForgetPushDevice`. Fetching the device token re-fires `addPushTokenListener`, so the listener passes its token to `refreshPushDeviceRegistration` and never fetches one (a loop that flooded the API in builds 40 and 41).

UI:

- Native controls (Compose in base files, SwiftUI in `*.ios.tsx`), not the web look; radii from `theme.ts` by role.
- Loading is skeletons or `LoadingLogo`, never `ActivityIndicator`. A failed load with no data renders `QueryErrorState`, never defaults or an empty list.
- Settings pages render through `SettingsPage` (native sections, draft `SaveBar`).
- iOS sliders are the SwiftUI `Slider` (`slider.ios.tsx`): a JS `PanResponder` can never win against the navigation back swipe or a sheet drag.
- `SwitchRow` toggles from the whole row (an RN `Switch` inside a SwiftUI sheet can't be reached).
- iOS buttons get their disabled look from SwiftUI alone (extra RN opacity makes labels unreadable).
- `PageHeader` `options` must stay referentially stable (a new object loops `setOptions`).
- Toasts through `useToast` are hidden under an open native sheet: close the sheet first. Reversible actions use an Undo toast; irreversible ones keep their alert.
- Bottom sheets go through `Sheet`; iOS can't present a sheet while another animates away (`useQueuedSheetPresentation`). Drawer-like routes are native `formSheet`s (`SHEET_ROUTE_PATTERN`); Android form sheets can't host a pushed page.
- `SheetContent` caps its height above the keyboard (`useKeyboardHeight`), or iOS pushes the top of a tall sheet off screen. Sheets with their own scroll view around inputs use `InputRevealingScrollView`.
- iOS form sheets: `sheetOptions` adds `bottom: 0`, sheet screens keep their root `View` `collapsable={false}`, actions go in `PinnedActionsLayout`'s bottom bar, never a `KeyboardAvoidingView` root.
- iOS widgets (`expo-widgets`): the `"widget"` layout runs in the extension and can reference only `@expo/ui` components, modifiers and `PlatformColor`, with pre-translated strings; shared layouts are imported by relative path. Keep system margins and flexible frames, never fixed heights.
- iOS widgets get data only from the app (the extension never fetches): `useHomeWidgetSync` pushes while the app runs and once more as it goes to the background, and the `expo-background-task` task (`background-widget-refresh.ios.ts`, a `BGProcessingTask` the system schedules, 15 minutes at the soonest) refreshes them while it is closed through shared `buildHomeWidgetSnapshots`. The background task has no stream, so it never writes the scanner widget (`liveScanners: null`). Card of the day in the large size shows only its scope's first card, from the `normal` image (`WidgetCard.largeImageUri`); every other widget image is the `small` one.

Camera and inference:

- Camera screens mount the `Camera` only through `useCameraMountReady` and unmount on blur: tearing a session down mid-configuration crashes natively. Keep `patches/react-native-vision-camera@5.2.3.patch` (upstream PR #4215) until a release includes it.
- Captured photos go through `resizeAsync` before reading pixels (iOS orientation).
- Live frames go through `useLiveFrameSource` (`takeSnapshot()` throws on iOS). Torch through `useCameraTorch` (re-applied on `onStarted`).
- ONNX runs on the CPU provider only so embeddings match web and server.
- iOS takes ONNX Runtime from our own mirror (`plugins/onnxruntime-c-mirror.json`); to change versions run `node scripts/mirror-onnxruntime-ios.mjs <version>`.

Sign-in:

- Expo social sign-in relies on nginx redirects to `MOBILE_SOCIAL_SIGN_IN_APP_CALLBACK_URL` (hardcoded in `nginx.conf`, keep in step); it must be a server redirect (Android Custom Tabs).

### Chrome extension (`packages/chrome-extension`)

- Talks to Mault only through `/v1` with an org API key (`/v1/tcgplayer/listings`, `/v1/tcgplayer/listings/listed`); TCGplayer only through the seller portal (CSV import for Level 4, or the checklist/autofill for any level), never TCGplayer APIs. Autofill fills the product page on open; it clicks TCGplayer's Save only from the user's Save and next press or while the user's Run automatically is on, and only once price and quantity are both filled. Automatic listing runs in the one tab that started it (`autoRunToken` matched against that tab's sessionStorage, so a second tab never saves the same card), only on seller portal product pages, and pauses itself on any fill, limit or save problem. A card counts as listed only when TCGplayer redirects to the catalog for its `productId` soon after the Save click (`savedItemIndex`); a failed save alerts and stays on the product page, and the success banner's text varies, so never match it. Listing logic (`planTcgplayerSync`, `buildTcgplayerImportCsv`, `buildTcgplayerHandListingItems`) lives in `shared`.
- Import `shared` by relative module path, never the `@magic-vault/shared` barrel (its side-effect schema module bloats the bundle); type-only barrel imports are fine.
- Strings live in `static/_locales/{en,de,fr}/messages.json`; the TCGplayer page panel renders in a shadow root.
- A copy counts as sent once the user confirms the import (`collection_cards.tcgplayer_listed_at`); price-only syncs never change quantities.
- The extension is a hosted-only feature: it always talks to `https://mault.xyz`, with no address setting, no optional host permissions and no self-hosting wording in its UI or store copy. `MAULT_EXTENSION_DEV_URL` at build time is the only override, for local testing, and such builds are never published.
- Listing is opt-in: only copies with `collection_cards.ready_to_list_at` (the `readyToList` card tag) are offered to marketplaces, already listed copies stay for price updates, and delisting clears it. `BUSINESS_CARD_TAGS` (ready and listed tags) need `businessTools`: clients list tags through shared `cardTagsFor`, and the tags route answers 400 without the feature.
- Listings are per marketplace: shared `MARKETPLACES` is the registry (key, name, listed tag), `collection_cards.marketplace_listings` is a jsonb map of marketplace key to listed date (read and written only through `lib/marketplace-listings.ts`), and clients get `ScannedCard.marketplaceListings` (collection and storage reads, hidden from guest links, the representative copy's on grouped tiles), the `marketplaceListing` card filter and one `listedOn…` card tag per marketplace for listing and delisting by hand. A new marketplace is a registry row plus its tag name in each locale. Whatever marks cards listed calls `emitCollectionCardsChanged`; a delisted copy counts as unlisted, so the extension offers it again.
- Sent prices are per marketplace too: `collection_cards.marketplace_sent_prices` maps marketplace key to the price last sent (read and written through `marketplaceSentPriceSql`/`recordMarketplaceSentPrices`; `tcgplayer_sent_price` is no longer read). The Pricing page's Price updates tab (flag `marketplacePriceUpdates`, `GET /business/marketplace-price-updates`; the overview only shows a to-do count from it) lists listed copies whose listing price (`MARKETPLACE_LISTING_PRICES`: the copy's sell price, or Mana Pool's per-printing highest) differs from the sent one, across every released marketplace in the org's `listingCurrency`. `POST /business/marketplace-price-updates` runs each marketplace's `MARKETPLACE_PRICE_UPDATERS` entry (registry `updatesPricesFromMault`); others are told to use their own tool. A new marketplace adds a listing-price function and, when Mault can send prices, an updater.

### Desktop (`packages/desktop`)

- Loads the hosted web app, never a bundled copy. The web app talks to it only through the feature-detected `window.maultDesktop` bridge (`DesktopBridge` in `shared`, methods optional for older shells).
- The footer shows web and desktop versions in the shell (`AppVersion`, flag `desktopVersionInfo`, bridge `getAppInfo`); shells without `getAppInfo` read as unknown.
- The web `AppTopBar` is the drag region; its buttons, links and inputs stay `no-drag`.
- Native vision (flags `desktopNativeInference`, `desktopLocalOcr`): `vision-worker.ts` runs in a `utilityProcess` and reuses server `lib/ocr.ts`, `paddle-ocr.ts` and `models/model-registry.ts` by relative import, so those stay free of `db`, route and env-dependent imports. Only `VISION_ALLOWED_MODELS` run, on the CPU provider (embeddings equal the catalog's). Every desktop session, OCR included (`setPaddleOcrSessionOptions`), uses `VISION_SESSION_OPTIONS`: 4 intra-op threads and no spinning, because ORT's default spinning pool keeps burning CPU between detector runs and starves the renderer. Any failure falls back to the browser runtime (or server OCR) for the page.
- `onnxruntime-node` and `sharp` are devDependencies (a real `dependencies` entry makes electron-builder pack the whole workspace): `stage-vision-runtime.mjs` npm-installs them into `resources/node_modules`, which `app.asar/dist` resolves by walking up (utility processes ignore `NODE_PATH`).
- `/by-text` uses client `ocrReadouts` only when `ocrReadoutsGameKey` equals the game it resolved and the flag is on for the org; otherwise the server reads the text.
- Close to tray (flag `desktopCloseToTray`): the window hides instead of closing only while scanner buttons are published (`scanner-controls.ts`, shared by thumbar and tray); `DesktopWindowState.inTray` keeps the PiP from opening.
- `backgroundThrottling: false` hides occlusion from the page, so "covered or minimized" comes from `window-state.ts`/`window-coverage.ts`.
- Thumbnail buttons: no calls until shortly after the main window is first shown, and never pass `flags: ["enabled"]`.
- Serial permissions only allow ports picked through `device-picker.ts`; the permission handler receives Chromium's snake_case object.
- Build channel `MAULT_DESKTOP_CHANNEL` is baked in by tsup and read by `electron-builder.config.js`; keep the two configs' channel lists in step.
- Document scanners (Windows): `scanner-helper/` on NAPS2.Sdk (LGPL: ship its DLLs unbundled, never single-file), WIA only through WIA 1.0 mode (NAPS2 TWAIN transfers the whole hopper). Duplex caps can only be read outside WIA 1.0 and some drivers then scan one side, so a feed waits at most `BackSideWait` for the back and the session drops to one side (waiting fed the next card as the "back"). The renderer never passes paths.
- Document scanner speed: with flag `documentScannerContinuousFeed` the helper keeps one front-only feeder job open (`ContinuousFeederJob`) and gates each sheet by blocking NAPS2's `PageStart` until the next `feed`, so a feed never pulls a card nobody asked for. With `documentScannerSpeedups` a sorter scan identifies while the card drops and `routeCardToBin` waits for the IR landing (`RouteFeedCoordination.waitForCardToLand`) before routing; scan width narrows only after `FEEDER_SCAN_LANE_LEARNING_CARD_COUNT` cards and returns to full width for the session once a card touches the page edge. With `documentScannerEarlyFeed` (firmware `moduleOneClearEvent`, 2.16.0+) the route asks for `announceClear` and the next scanner feed starts on `{"event":"moduleOneClear"}`, skipping the module 1 check that would otherwise wait behind the running route. Document scans search orientations and route early like the webcam (their own remembered orientation), never by a scanner-only rule. `addCard` defers the session list, pending cards and announcement to the next task (`createDeferredScanPublication`, flushed before any undo or save), because those stores render synchronously and held the route back.
- Scanner pages: never perspective-dewarp or crop by brightness thresholds (light borders read as background); see `drawScanPageCardRegion`, `straightCardCropOnPage`. Flatbeds scan the full glass width, never a card-sized area.

## Deploys

- `deploy.yml` builds GHCR images from master only: a push to master deploys to the development instance only the containers whose files that push changed (`:dev`, no release commit or tag), and production (`:latest`, version bump, commit and tag) is a manual dispatch; dispatching with `environment: development` redeploys dev by hand. Files the plan stage changes reach later stages only through the `release-overlay` artifact, so never change build inputs in a later stage.
- Anything that changes a baked-in file (e.g. firmware) must dispatch `deploy.yml`. The bundled firmware version is read from `firmware/main/main.ino` `FIRMWARE_VERSION` by the server and served via `/public/version`.
- The web image rebuilds only when its change filter matches: add any new file the image copies to that filter. A new file the Pi bundle copies goes in `BUNDLE_SOURCES` in `pi-release.yml`.
- A release with `deploy_to_coolify` off tags the work as released, so the next release won't deploy it: bring hosted up with a forced deploy, never a rollback to that tag (rollbacks skip migrations).
- Every release workflow takes a `rollback_tag`. Desktop, firmware and mobile rebuild the tag under the next version (updaters and stores never take a lower one).
- `cli-release.yml` is dispatched by hand from master, publishes `packages/cli` to npm (Trusted Publishing; only rollbacks need `NPM_TOKEN`) and owns its version; its rollback moves npm's `latest` dist-tag. CLI installs run `docker-compose-coolify.yml` from master (or the pinned tag) plus a generated override: it has no `env_file`, so a server variable self-hosters set must be listed in its `environment`.
- `chrome-extension-release.yml` is dispatched by hand from master, only builds the store zip (uploaded by hand) and owns the extension's version in both `package.json` and `static/manifest.json`.
- `mobile-release.yml` builds; on master it also submits iOS to App Store Connect (store ids from environment variables). Android is turned off there for now. The mobile version is bumped by hand.
- Publishing identity is never committed (`MAULT_DESKTOP_APP_ID`, mobile bundle ids, `EAS_PROJECT_ID`, gitignored `packages/mobile/eas.json`).
- Better Stack monitors are owned by `scripts/better-stack-uptime.mjs` (`pnpm uptime:sync`).
