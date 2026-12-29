---
paths:
  - "packages/server/**"
  - "drizzle/**"
---

# Server

## Auth and roles

- `AUTH_PROVIDER` is `neon` (default) or `local` (`auth/index.ts`); route code never branches on it.
- Hosted-only features (billing, pricing, linked Pis, match validation, stats-sync receiver vs pusher) check `MAULT_HOSTING` (`hosted`/`self`, server `isHostedInstance()`, web `IS_HOSTED_INSTANCE`, Expo `IS_HOSTED_INSTANCE`), never `AUTH_PROVIDER`: self-hosters can run Neon. Unset falls back to `self` for `local`, `hosted` for `neon` (shared `resolveMaultHosting`). Bearer tokens, never cookies. The active org lives in localStorage for both providers.
- Org routes: `requireAuth` -> `requireOrg` (`X-Org-Id` adds `org_id` to claims) -> `requireRole`/`requireOrgRole`. SSE (`routes/stream.ts`) rebuilds the same claims; without `org_id` every `orgRls` table reads empty.
- Staff routes: `requireRole(...PLATFORM_STAFF_ROLES)`; card sync, card database tools, plans and developer stay `requireRole("admin")`. Web gates with `useRole().isStaff`, `AdminGuard`, `adminOnly`.
- `ORG_SETTINGS_MANAGER_ONLY_KEYS` are owner/admin only: `PUT /org-settings` refuses a member only when one actually changes (clients resend whole drafts).
- Role/membership lookups are cached 10 s, then served stale up to one more TTL while refreshing: a revocation can last 20 s. Null results are never cached.
- A 401 retries once with a fresh token: web `fetchWithAuthRetry` (all `api*` helpers), Expo `apiRequest`. Raw `fetch` with `getAuthHeaders` doesn't retry.
- A 403 signs the web client (and Expo versions before app sessions were kept) out, so owner/admin checks on member-reachable pages are inline.
- Impersonation tokens carry the `impersonation_audit` guid as `jti`. Routes that create credentials or lasting access, change members or billing, or delete org data use `rejectAccountChangesWhileImpersonating`; scanning and hardware use `rejectWhileImpersonating`.
- Starting or leaving impersonation is always a full page load (web `lib/auth/impersonation.ts`), never an in-place switch: caches, stations and the stream aren't keyed by user. Only a 401 ends it (a 403 never does), so a failed session lookup must throw, never read as signed out. Screens on `neon.auth.organization` act on the staff member's own organization and stay blocked, and stored scan saves wait until it ends.
- Impersonation is view only unless `impersonation_audit.allows_edits` is true, which needs the staff member's own password checked by the server on every start (`authProvider.isCurrentPassword`). `requireAuth` refuses every other method with 409 `impersonation_view_only`; a POST that only reads and that pages need goes in `VIEW_ONLY_IMPERSONATION_POST_PATHS`, never by trusting `markRequestAsReadOnly`.
- Own-auth (`local`): `getOwnAuth()` stays lazy (`createOwnAuth()` throws in production without `OWN_AUTH_TOKEN_PEPPER`). `LocalEmailProvider.send()` never throws; invite links are captured via `inviteCaptureStorage`. The first account on a fresh instance becomes platform admin. Password-reset responses stay generic.
- Neon on web: calls go through nginx's same-origin `/neon-auth/` proxy (Safari blocks Neon's third-party cookies); the proxy strips `X-Forwarded-*`/`Forwarded` (Neon returns `INVALID_HOSTNAME`). `link-social` fails here (`state_mismatch`): providers are added only by signing in under the same email.

## Database access and RLS

- User-scoped access goes through `authQuery(jwtClaims, tx => ...)`, which switches to role `authenticated` (the app role has BYPASSRLS). Plain `db` is only for intentional bypass (sync, webhooks, bootstrap, stats), so org filters stay in every query.
- New user/org tables use `.enableRLS()` + `crudPolicy` and need grants in `db/bootstrap-local.sql`.
- Hosted must run `auth.user_id()` in the same statement before `set_config('request.jwt.claims', ...)`: `pg_session_jwt` loading inside the membership check wipes the claims.
- Under RLS only leakproof operators become index conditions: compare a `timestamp` column to a `timestamp`, never a `date`. Reads of `collection_cards` by collection also state `cc.org_id` as a literal; the `collection_cards_collection_org_dependency` statistic (created in a migration, not in `schema.ts`) keeps the policy's `org_id` clause from collapsing row estimates.
- Never spread a request body into `.set()`/`.values()`: list fields explicitly (`pickCalibrationValues`).
- `runConfiguredTransaction` sends BEGIN and the claims with the transaction's first statement (`db/transaction-start.ts`), and a transaction that never sends one skips BEGIN and COMMIT; Drizzle must only reach the connection through that client.
- Hot GET reads use `authReadQuery` (`BEGIN READ ONLY`, answers before a background COMMIT); one that writes fails with 25006 and reruns through `authQuery` with a warning, so fix the route rather than relying on it.
- Stream events and other effects of a transaction's writes go through `afterTransactionCommit(tx, ...)`, never `emitToOrg` mid-transaction.
- A request holds at most one pooled connection: run cached aggregates before or after its transaction, never in parallel. Single statements issued while a transaction may be open (names, stored cards, live prices) use `singleStatementDb`, never `db`.
- `nginx.conf` reuses its connections to the API (`upstream api_server`): Node accepts one new connection per event loop turn, so one per request queues for seconds under load and shows in no log. `API_KEEP_ALIVE_TIMEOUT_MS` stays above nginx's 60 s, or nginx sends requests on closing connections.
- Every pool comes from `createPool`, which handles lost connections: a `pg` pool or client without an `error` listener ends the whole process when the database drops a connection.
- `GET /app-bootstrap` (`routes/app-bootstrap.ts`) answers what every signed-in page asks for: it runs the existing GET handlers in a few groups, each inside one shared transaction (`sharedAuthQuery`; `authQuery`/`authReadQuery` join it while it is open). It uses its own `appBootstrapPool`, since a group can wait on a cache fill queued for the main pool. Handlers whose reads are all cached, or that read outside a transaction, run outside the groups (`loadThroughCaches`), so a warm app start takes no connection for them. A section that fails is left out and the client loads it alone. The sections reuse the checked sign-in through `INHERITED_AUTH` (a symbol in the env, never settable by a request) and their JSON is joined as text, never parsed and serialized again: each app start is CPU on the one API process.
- Work no request waits for (bulk jobs, repricing, webhooks, price sync follow-ups, inventory and value snapshots, stock sync) runs on `backgroundWorkDb`, so it never takes a request's connection.
- Reads for public pages use `publicReadQuery` (read only, `DB_PUBLIC_READ_STATEMENT_TIMEOUT_MS`), and their caches load through `createSharedLoads` so visitors arriving together share one query. Never set a timeout as a connection startup parameter: Neon's pooler refuses it.
- Neon scales to zero after ~5 idle minutes, so nothing may poll the DB on a timer. `/public/health` only runs `select 1` while the pool already holds connections; uptime monitors use `/public/version` and monitored endpoints never touch the database.

## Live stream and shutdown

- `/stream` sends `stream_ready` with its id; `POST /stream/:streamId/watch` replaces the watched collections on that open stream. Session loads for one stream share one transaction (`lib/watched-collections.ts`), never one connection each. The `guids` query stays for store apps.
- On SIGTERM the server stops accepting, waits up to `SHUTDOWN_REQUEST_DRAIN_MS` for open requests and exits (`lib/server-shutdown.ts`, under Docker's 10 s). Live streams are cut, never ended: `react-native-sse` doesn't reconnect after a stream that ends cleanly.

- `lib/server-load-log.ts` logs one `[load]` line a minute while the server is used: event loop delay, open streams, and the wait for each database pool and for card search. A new pool joins its list. It never queries the database.

## Route handlers, logs and errors

- No try/catch in route handlers: `app.onError` returns the JSON 500 (`/v1` has its own). Catch only to map a specific error.
- Logs and error reports never carry query strings or SQL parameters (tokens travel in `?token=` and share links): see `lib/error-redaction.ts`; reports send `path`, not `url`.

## Soft deletes

- Hard-deleted only: `collection_cards`, `foil_lighting_calibration_cards`, unmatched scan photos, `cards`, `webhook_endpoints`, expired Pi pairings and setup codes, whole-org purges, closed trade offers and reservations, handled `marketplace_stock_removals`, `blocked_guests` (unblock), `org_custom_domains` (removed from Cloudflare first), `manapool_connections` (unlink), `push_devices` (unregister, Expo `DeviceNotRegistered`, account deletion), `bulk_jobs` and `bulk_job_notices`, `looking_for_cards`. Everything else sets `is_deleted`.
- Every read, count, limit check and lookup filters `is_deleted = false` (including `with:` blocks and raw SQL). Uniqueness uses partial indexes on live rows; upserts set `isDeleted: false`.
- A new soft-deletable table needs the column, filtered reads, `DELETED_ITEM_TYPES` and `routes/admin/deleted-items-sources.ts`. An org-owned one also needs `deleted_at` with the `stamp_soft_delete_time` trigger (deletes rarely touch `updated_at`) and an entry in `lib/deleted-items-purge.ts` (`deleted-items-purge.test.ts` checks).
- Org-owned soft-deleted rows are hard-deleted `DELETED_ITEM_RETENTION_DAYS` after `deleted_at` by `scripts/purge-deleted-items.ts` (hosted: daily `deleted-items-purge.yml`, self-hosted by hand; `--dry-run` only counts). Platform tables (games, announcements, feature highlights) are never purged, and intake lots or storage locations that cards still reference are kept.
- Staff restore deleted items per organization: the web admin Organizations page (path `users`) lists organizations with a Users drawer (impersonation) and a Deleted items drawer (`GET /admin/deleted?orgId=`, `platform` for items with no organization); without `orgId` the endpoint still lists everything for the Expo Deleted items screen. With flag `mobileStaffTools` Expo's Users page has the same Organizations tab, without impersonation.

## Sandbox organizations

- Admins duplicate an organization from the admin Organizations page (own password checked by `lib/staff-password.ts`; desktop web only, staff-only so no flag). `sandbox_organizations` marks the copies: only those can be deleted there, they never pay (`checkout.ts` refuses), and platform-wide counts and queues leave them out (`notInSandboxOrganizationSql`). Scans in a sandbox are never written to `scan_stats`: insert there only through `scanStatsInsertOutsideSandboxes`.
- `lib/sandbox-organizations/table-copies.ts` lists what is copied: a new table with `org_id` joins it or `ORG_TABLES_LEFT_OUT_OF_SANDBOXES`, and a new column holding a row id, guid, storage key or outside account needs an override (`sandbox-organizations.test.ts` checks). New guids are derived from the old ones (`sandboxGuid`), so references map without a lookup table.
- Everything but cards is copied at once; cards and photos follow in the `sandboxCopy` bulk job. Deleting is the `sandboxDelete` job: members are removed when it is queued, cards go in chunks, and `finish` removes the rest and the organization in one transaction . Pressing Delete again retries a failed one. Both jobs belong to the admin's active organization (`subject_guid` is the sandbox), so its Background tasks page shows them; never queue them on the sandbox.

## Auditing

- All auditing lives in the one `audit_log` table (entity type and id, action, actor, before/after); never add a per-feature audit or history table.
- Mutating routes open their transaction with `auditedQuery(c, (tx, audit) => ...)` (`businessQuery` and `/v1` `auditedApiKeyQuery` build on it) and record in that transaction with `audit.record`/`logActivity(audit, ...)`; background jobs use `automaticAuditRecorder`.
- Every write to a tracked `collection_cards` field goes through `withCardAudit` (`lib/audit/card-changes.ts`); scan saves skip the snapshots (placement on add passes `null`, re-sort records directly).
- `audit_log` has no foreign keys and outlives what it describes; only whole-org purges delete it. Configuration history endpoints read it and keep their response shapes.
- Instance data sections (`lib/data-sections.ts`, admin App settings, flag `dataSectionSwitches`) can switch off change history: the recorder then keeps only `AUDIT_ACTIONS_READ_BY_OTHER_FEATURES`, so an action a feature reads back (limits, reverts, pick runs) joins that list. The CLI asks for the same switches (`DATA_SECTION_CHOICES` in `packages/cli`, kept in step with `DATA_SECTION_KEYS`; `matchValidation` is hosted-only) and saves them through `scripts/data-sections.ts`, which also turns `dataSectionSwitches` on for everyone when a section is off; the server reads them only at startup, so the CLI restarts it.

## Caches and in-process state

- In-process server state (locks, leases, sorter links, rate limits, machine status) is per process.
- Every in-memory read cache registers with `lib/cache-registry.ts` (the `create*Cache` helpers do it; hand-rolled `Map`s call `registerMapCache`). Token-keyed caches register with `hasSecretKeys`.
- Filtered collection summaries retain cached totals across card writes for 15 s, then refresh on demand in the background with a further 15 s stale window; broader org invalidations discard them. Collection query functions forward TanStack cancellation through `apiGet`, including auth retries.
- Repeated org reads use `createOrgReadCache`: keys carry every input; per-role filtering runs after.
- `requireOrg` bumps the org data generation after every non-GET unless `markRequestAsReadOnly`; writers outside `requireOrg` call `invalidateOrgReadCaches`.
- `invalidateOrgCardReadCaches` spares `isUnaffectedByCardWrites` caches; a new cache is card-dependent unless no card save can change it.
- `emitToOrg` flushes the org's read caches unless the event is in `ORG_EVENTS_WITHOUT_DATA_CHANGES`: status-only events (machine status, Pi state) belong there.
- Sorters connecting, disconnecting, linking or raising an alert call `announceSortersChanged` (`sorters_changed`, throttled); clients refetch sorter links and fleet health on it and poll only as a 60 s fallback.
- Stored snapshots (`lib/stored-snapshots.ts`) compute on their own `storedSnapshotPool`; `isRefreshing` means a compute is running (a stale read waiting out its spacing is not refreshing) and failed computes back off like slow ones. Home reads the single `home-snapshot` org variant and refetches on `ORG_CARD_STATS_REFRESHED_EVENT`, never by polling. Everything Home derives from `collection_cards` (values, picks, recent cards, 14-day counts by `scanned_at`) lives in that snapshot, so `/overview` requests only fetch the picked rows by guid: a new Home figure joins the snapshot and bumps `ORG_HOME_SNAPSHOT_PAYLOAD_VERSION`. Snapshot SQL reaches cards through live collections (`collection_id` index conditions, `OFFSET 0` laterals), never an org-wide or platform-wide index scan, since deleted collections keep their cards. The Home and stats snapshot computes (and Home's pending read) run with `ORG_CARD_SNAPSHOT_TRANSACTION_SETTINGS` (nested loops and bitmap scans off, so the plan never depends on row estimates): every table read in that SQL is a lateral, since a plain join to a table there scans the whole table. The pending payload is loaded once per refresh, not per request, and a stale snapshot whose last compute outlasted `STORED_SNAPSHOT_STALE_WAIT_MS` is served without waiting.
- The stats report is one stored snapshot per scope (org or collection) holding every range's figures and a year of daily activity; `statsReportForRange` derives the requested range, so a new range-dependent figure is stored per range, never as a snapshot per range. Its per-card pass (and Home's) is an index-only scan of `collection_cards_inventory_group_idx`: a new per-card input joins that index after the grouping columns, and only the top cards read table rows.
- `GET /collections` takes card counts from `collection_card_stats` only for collections with no dirty mark (`loadStoredCollectionCardCounts`) and counts the rest exactly.
