# @magic-vault/server

The Mault API: Hono 4, Drizzle ORM and PostgreSQL with pgvector. It owns auth, organizations, collections, card catalogs and prices, scan matching (an in-memory embedding index plus PaddleOCR on onnxruntime-node), the public `/v1` API and webhooks, and, on a Raspberry Pi, the headless scan session.

## Setup

The server reads the root `.env`. Pick Neon or local auth first: see the [self-hosting guide](https://mault.xyz/self-host).

```bash
pnpm install
pnpm --filter @magic-vault/server db:migrate
pnpm --filter @magic-vault/server dev        # API on :3001 (pnpm dev at the root also starts the web app)
```

Routes have no `/api` prefix: the web app's Vite proxy and nginx strip it.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm --filter @magic-vault/server dev` | API with hot reload |
| `pnpm --filter @magic-vault/server build` | Builds `dist/` with tsup (API, Pi link runtime and scripts) |
| `pnpm --filter @magic-vault/server test` | Tests in `tests/*.test.ts` (node:test) |
| `pnpm --filter @magic-vault/server db:generate` | Migration from `src/db/schema.ts` changes |
| `pnpm --filter @magic-vault/server db:migrate` | Applies migrations to `DATABASE_URL` |
| `pnpm --filter @magic-vault/server db:push` | Pushes the schema directly (local iteration only) |
| `pnpm --filter @magic-vault/server db:studio` | Drizzle Studio |
| `pnpm --filter @magic-vault/server sync:catalogs` | Syncs card catalogs from their sources |
| `pnpm --filter @magic-vault/server catalogs:import` | Installs published card catalogs |
| `pnpm --filter @magic-vault/server sync:prices` | Pulls prices |

Read [`CONTRIBUTING.md`](../../CONTRIBUTING.md) before shipping a migration: Drizzle orders migrations by journal timestamp, so check them after merging branches.

## Card catalogs

`sync:catalogs` runs the card sync (the same worker the admin page starts) in its own process against `DATABASE_URL`, one game and language at a time. `--games=mtg,pokemon` and `--languages=en` limit it, `--force` resyncs. A running server picks up new cards within a minute. [`card-catalog-sync.yml`](../../.github/workflows/card-catalog-sync.yml) runs it nightly for mault.xyz.

The same workflow then publishes every catalog to the [`card-catalogs`](https://github.com/maultxyz/mault/releases/tag/card-catalogs) release, so self-hosted installs never call the card APIs or embed card images themselves:

- `manifest.json` lists a `game-<key>-<hash>.json.gz` per game and a `cards-<key>-<lang>-<hash>.ndjson.gz` per language (embeddings included), with sizes and SHA-256, plus the embedding and printing mark versions they were made with.
- `scripts/export-card-catalogs.ts` exports only catalogs whose cards changed since the published manifest.
- `scripts/import-card-catalogs.ts` (`dist/scripts/import-card-catalogs.js` in the image) downloads, checks and upserts: `--games=mtg,pokemon --languages=en` (or `all`) installs, `--update` refreshes what is installed, `--list` shows what is published, `--force` re-reads installed files. It never removes more than 10% of a catalog at once, and refuses catalogs made with another `CARD_EMBEDDING_VERSION` or `PRINTING_MARK_VERSION`. `CARD_CATALOG_SOURCE` (or `--source=`) points it at another URL or a local folder.

Games that aren't published can still be synced from Admin.

## Prices

`node dist/scripts/sync-prices.js` (or `sync:prices`) pulls TCGplayer prices and SKU ids (through TCGTracking), Cardmarket and Card Kingdom, downloading only what changed. Nothing runs it automatically.

- Once a day is enough; a failed run waits for the next one.
- After your first game sync, run it once by hand: cards have no price until then. `--force` re-downloads everything.
- `--games=mtg` (comma-separated) limits every source to those games.
- Set `CARD_API_USER_AGENT` to a name unique to your install: a source that blocks a name blocks every install using it.

With Docker Compose from a checkout, schedule it with cron (replace `/opt/mault` with your `docker-compose.yml` folder):

```cron
0 4 * * * cd /opt/mault && docker compose exec -T server sh -c 'if [ "$AUTH_PROVIDER" = local ]; then export DATABASE_URL="${DATABASE_URL:-postgresql://mault:$POSTGRES_PASSWORD@postgres:5432/mault}" DATABASE_SSL="${DATABASE_SSL:-false}"; fi; exec node packages/server/dist/scripts/sync-prices.js' >> /var/log/mault-prices.log 2>&1
```

Installs made with the setup command run catalog updates and the price sync daily in their `jobs` container (`dist/scripts/run-daily-jobs.js`, at `MAULT_DAILY_JOBS_HOUR`).

## Deleted items

Deleting a collection, preset, sorter, storage location or similar item only hides it, so it can be restored. `node dist/scripts/purge-deleted-items.js` permanently removes items deleted more than 7 days ago, including a deleted collection's cards and scan images. `--dry-run` only prints what would be removed. Nothing runs it automatically on self-hosted installs.

## Related

- [API guide](https://mault.xyz/features#api) and [`packages/api-docs`](../api-docs/README.md)
- [Self-hosting guide](https://mault.xyz/self-host)
- [Raspberry Pi host](../../scripts/pi/README.md)
