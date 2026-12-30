---
paths:
  - "packages/server/src/routes/v1/**"
  - "packages/server/src/routes/public/**"
  - "packages/server/src/routes/sync-api/**"
  - "packages/server/src/lib/public-api/**"
  - "packages/api-docs/**"
  - "packages/**/*public-api*"
  - "packages/**/*webhook*"
  - "packages/**/*webhook*/**"
  - "packages/**/*api-key*"
  - "packages/**/*api-key*/**"
---

# Public API and webhooks

- `/v1` is defined once in `shared` (`schemas/public-api.schema.ts`, `PUBLIC_API_ENDPOINTS`): a new endpoint needs a registry entry, schemas and a handler in `routes/v1/index.ts`, then a regenerated `openapi.json`.
- `/v1` follows Scryfall conventions (`object`, snake_case, list envelope), not `{ success, data }`.
- API-key queries run through `apiKeyQuery(orgId, ...)`; a `/v1` query on a new table needs a migration grant and an `api-service-policy-*` policy.
- Sync API keys (`mvsync_`) are platform-level; `/sync-api` checks `SYNC_API_KEY_PERMISSIONS`.
- `/public/*` limits are per visitor (`VISITOR_ADDRESS_HEADER`) with a per-link backstop: see `sharing.md`.
- Webhook events are saved in the transaction that makes the change (`recordWebhookEvent` in `lib/webhooks/event-outbox.ts`, table `webhook_events`, only for organizations with a subscribed endpoint), then turned into deliveries by a worker, so a restart never loses one. A plain `db.transaction` calls `wakeWebhookEvents()` after its commit. Deliveries use `safeLookup` and no redirects. A new event needs `WEBHOOK_EVENTS`, a `RecordedWebhookEvent` kind, its data in `loadWebhookEventData` and translations.
