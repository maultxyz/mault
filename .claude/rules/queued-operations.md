---
paths:
  - "packages/**/*bulk-job*"
  - "packages/**/*bulk-job*/**"
  - "packages/**/*background-task*"
  - "packages/**/*queue*"
---

# Queued operations

- Large operations are `bulk_jobs` worked through in chunks by `lib/bulk-jobs/scheduler.ts`: at most `BULK_JOB_MAX_RUNNING_ORGS` organizations at once per process, one job at a time per org, and organizations take turns after every chunk. A new large operation is a job kind with a handler, never its own background loop.
- `cardsFromLocation`, `csvImport`, `reprice` and `repriceUndo` queue only above `BULK_JOB_INLINE_MAX_CARDS`, with flags `backgroundBulkActions` and `queuedOperations` on, and only when the request sends `canRunInBackground`: older store apps would read zero counts as done. Their `subjectGuid` is random, so older apps never show them as raw keys.
- `bulk_jobs.server_url` names the server that queued a job, so a server restarting on a shared database only picks up its own.
- The person who started a job gets a `bulk_job_notices` row in the finishing transaction (kept `BULK_JOB_NOTICE_RETENTION_DAYS`), a toast and a `backgroundTasks` push; never while impersonating. Failed jobs stay in `bulk_jobs` until retried or dismissed (intake ones can't be dismissed).
- The queue is shown to its organization on Background tasks (web `/app/background-tasks`, Expo `background-tasks`, from the desktop footer and the phone top bar (both always there, also when idle), the bell and the account menu) and to staff on Admin > Queues (`GET /admin/queues`, desktop web), which also lists `price_sync_follow_ups`. Neither polls: the first follows `bulk_job_progress`, the second has a Refresh button.
- Chunks run inside a transaction: never look up catalog cards through `db` there, resolve them into the plan first.
