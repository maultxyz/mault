---
paths:
  - "packages/**/*plan-*"
  - "packages/**/*billing*"
  - "packages/**/*billing*/**"
  - "packages/**/*stripe*"
  - "packages/**/pricing/**"
  - "packages/**/*limit*"
  - "packages/**/*match-validation*"
  - "packages/**/*match-validation*/**"
  - "packages/**/*stats-sync*"
  - "packages/**/*stats-sync*/**"
  - "packages/**/*feature-highlight*"
  - "packages/**/*feature-highlight*/**"
---

# Plans, billing and hosted features

## Plans and billing

- A plan feature or limit is a `shared` key (`PLAN_FEATURE_KEYS`/`PLAN_LIMIT_KEYS`) plus its check, applied on create/enable only. Platform staff create unlimited collections (`hasUnlimitedCollections`), except while previewing a plan. Exceptions, both checked on every request in `requireOrg` and the stream (402, never 403): `membersPerOrg` (`member_seat_limit`) and `organizations` (`organization_membership_limit`, flag `organizationMembershipLimit`), which counts a user's memberships in orgs whose plan has a limit in join order (Business is unlimited). Memberships seen while their org had no limit or the flag was off are stored in `organization_membership_grants` and stay unlocked; billing routes use `requireOrgWhileMembershipLocked` so owners can still upgrade.
- Plan cards (landing page and `/pricing`, `features/pricing`) use `landing:pricing` copy for every plan key (all locales, `plan-bullets.test.ts` checks). The full comparison is only on `/pricing` (hosted only): rows from shared `PLAN_COMPARISON_GROUPS`, values from the live plan config, and `GET /public/pricing` returns `unreleasedComparisonRows` for rows whose flags aren't on for everyone (`plan-comparison.test.ts` checks keys and copy). A plan key still behind a feature flag goes in shared `PLAN_KEY_RELEASE_FLAGS`, which hides it from both.
- `businessTools` is "Buy and sell" in copy.
- Admins preview tiers with `X-Plan-Preview`, so plan checks go through `plan-config`, never `org_billing.plan`.
- Read prices via `findPlanPriceId`, never env vars. The webhook derives the plan from the price ID. `org_billing` is written only by `syncOrgBillingFromStripe`. The exceptions are the demo seeder (`scripts/seed-demo-org.ts`), which gives its own org `business` with no Stripe ids, and sandbox organizations, which copy the plan and status without them.
- The API overwrites the portal's default config per process, so dashboard portal settings don't stick.

## Other hosted features

- Match validation is hosted-only (not mounted with `MAULT_HOSTING=self`).
- Stats sync: self-hosted instances push only daily scan counts to hosted (`/stats-sync`). Synced counts never enter `scan_stats` or platform stats; leaderboards include them only with `includeSelfHosted=true`.
- What's new merges shared `RELEASE_FEATURE_HIGHLIGHTS` with staff `feature_highlights` (`lib/feature-highlight-selection.ts`). Uploaded media is `storage:<key>`, presigned on read; videos stay under nginx's 32 MB limit. Highlight text is i18n keys, so search is on-device.
