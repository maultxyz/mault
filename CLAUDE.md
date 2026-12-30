# CLAUDE.md

Conventions and non-obvious invariants only. Feature details belong in the code.

This file holds what applies to every task. Everything else is in `.claude/rules/*.md`, which load by themselves when a file matching their `paths` is read.

- **Before planning or answering about an area whose files aren't open yet, read its rules file** (index at the end).
- Each rule lives once, in the file it belongs to: add new ones there, in one line where possible, and here only when they apply to every task.
- New code outside a rules file's `paths` needs its path added there, or the rules never load.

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

Build Check (`build-check.yml`, Node 26, Python 3.13) runs the suites above only for packages a pull request changes, plus packages importing them (everything imports `shared`, desktop imports `server`); workspace config changes and manual runs run everything, so a new cross-package import or a test reading files outside its package needs its path in the `changes` job, and a new checked path also goes in the workflow's `paths` trigger (a pull request touching nothing listed starts no run). Server, web and the other packages check in parallel jobs. It doesn't validate physical USB/GPIO motion or cameras. Type-check via the `web` build (`tsc -b`) and editor diagnostics. See `CONTRIBUTING.md` (migrations, shared scanning checklist) and `README.md` (env, Neon, self-hosting).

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
6. Meet WCAG 2.2 AA on every surface (`accessibility.md`).
7. Put new user-facing features behind a feature flag (see Feature flags) and say which flag.
8. Keep the public `/features` guides in step with the app. A notable new feature gets a guide: a `FEATURE_GUIDE_GROUPS` entry (`planFeature`/`planLimit` when plan-locked) and `features:guides.<key>` in every locale, added when its flag goes on for everyone. A change to an existing feature's behaviour, labels, steps, limits or plan updates its guide in the same task.
9. Add every new user-facing feature to the public comparison list on `/pricing` in the same task: a row in shared `PLAN_COMPARISON_GROUPS` with the feature's own flag in `releaseFlags` (so it stays hidden until that flag is on for everyone), its `planFeature`/`planLimit` when plan-locked, and `pricing:comparison.rows.<key>` in every locale. Drop the flag from the row when the flag is deleted.
10. End with a per-surface summary: changed, unaffected, or not done, plus whether `/features` and the `/pricing` list were updated.

## Code style

- YAGNI, DRY after the second duplication, fail fast, simple first, delete aggressively.
- Verbose, self-documenting names (`waitUntilScanIsSaved: true`, not `wait: true`).
- No code comments in app code (firmware sketches keep theirs); record non-obvious things in the matching rules file instead. No `eslint-disable`.
- Types, interfaces and constants never live in component, hook or route files: `lib/interfaces/*` and `lib/constants/*`, shared ones in `shared`.
- Description text (section intros, hints, card and dialog descriptions, feature flags) is one short sentence of about 12 words, never over 16 unless a warning needs it: what it does, not how it works.
- Never use em dashes anywhere (code, copy in every locale, commits, chat).

## Architecture

pnpm + Turborepo, one root `.env`:

- `shared`: types, constants, zod schemas, rule engine, vision, serial protocol; no build.
- `server`: Hono 4, Drizzle, Postgres.
- `web`: React 19 SPA. The Vite proxy strips `/api`, so server routes have no `/api` prefix.
- `mobile` (Expo), `desktop` (Electron shell), `bot` (Discord), `api-docs` (Scalar), `shortener` (optional, :3003), `chrome-extension` (Mault Pricing Tool), `cli` (`@maultxyz/mault` on npm: the `npx` self-hosting wizard over the published images; English only, imports `shared` by relative path).
- `tutorials`: Playwright + Remotion, English only, never deployed.

## Feature flags

- Every new user-facing feature ships behind a flag and is released from the admin Feature flags page (admin only, desktop web), never by the deploy itself: merge and deploy with the flag off, then roll out off -> staff -> chosen organizations -> everyone.
- A flag is a key in shared `FEATURE_FLAG_KEYS` plus its name and description in web `admin:featureFlags.flags.<key>` (all locales). Unknown or unsaved flags are off.
- Server checks go through `isFeatureEnabled(key, { orgId, isStaff })` (`lib/feature-flags.ts`, settings in `platform_feature_flags`, plain `db`, cached per process and refreshed with the plan config and on save). API-key routes pass `isStaff: false`.
- Clients read resolved flags from the billing response (`featureFlags`): web `useFeatureFlag`, Expo `billing.data.featureFlags`. A flag is combined with its plan feature, never a replacement for it (`useMarketplaceListingsEnabled`).
- Gate entry points, writes and extra response data; flag-off responses omit the feature's fields so old and new clients behave the same. Migrations still deploy with the code, so they must be safe with the flag off.
- Once a flag has been on for everyone for a release, delete the key and its checks.
- CLI installs switch every flag on for everyone unless the person picks some off (`scripts/feature-flags.ts`, checklist names from web `locales/en/admin.json`); `mault update` switches on flags with no stored row, so a new flag reaches CLI installs on their next update.

## Rules index (`.claude/rules/`)

- `accessibility.md`: names, keyboard, contrast, announcements, forms, motion.
- `server.md`: auth and roles, impersonation, RLS and transactions, errors, soft deletes, sandboxes, audit log, caches and snapshots.
- `queued-operations.md`: `bulk_jobs`, background tasks, queues.
- `plans-and-hosted.md`: plan features and limits, Stripe, pricing page, match validation, stats sync, What's new.
- `public-api.md`: `/v1`, API keys, sync API, webhooks.
- `catalog.md`: game adapters, fields, stamps, TCGTracking, catalog sync and import.
- `foil.md`: finish and foil decisions, LED foil check and its calibration.
- `collection-cards.md`: saved card snapshots, filters, moves, CSV imports and exports, photo ZIPs, stats.
- `prices.md`: price matching, sell price rules, warnings, held changes, marketplace prices, price sync.
- `card-matching.md`: in-memory match index, OCR, printing marks, ONNX runtimes.
- `scanning.md`: scan workflow, capture, control cards, bins, saves, storage fill, review, presets.
- `firmware.md`: sketch, serial sessions, routes and feeds, LEDs, boards, Wi-Fi.
- `pi-host.md`: headless scanning, linked Pis, camera helper, install and updates.
- `sharing.md`: share links, public card pages, short links, profiles, events, org domains, shop sign-in.
- `trades.md`: looking for list, trade offers, counters, in-person trades, guest moderation.
- `business.md`: stages, permissions, intake, picks, reservations, sales, Mana Pool, marketplace sync, phone shop tools.
- `discord-bot.md`: guild links, notifications, DMs.
- `web-and-expo.md`: rules both apps share: forms, loading, phone tool flags, tray, card art, numbers.
- `web.md`: structure, loading, drafts, settings, admin, pricing workspace, overlays.
- `web-ui-style.md`: density, text, colors, surfaces, radius, public website look.
- `mobile-app.md`: product rules, native UI, sheets, widgets, camera, sign-in.
- `chrome-extension.md`: TCGplayer listing, ready to list, listed and sent-price records per marketplace.
- `desktop.md`: Electron shell, native vision, tray, document scanners.
- `deploys.md`: release workflows, images, rollbacks, versions.
