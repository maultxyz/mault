---
paths:
  - ".github/workflows/**"
  - "Dockerfile*"
  - "docker/**"
  - "docker-compose*"
  - "scripts/*.mjs"
  - "packages/cli/**"
---

# Deploys

- `deploy.yml` builds GHCR images, for production from master only: a push to master deploys to the development instance only the containers whose files that push changed (`:dev`, no release commit or tag), and production (`:latest`, version bump, commit and tag) is a manual dispatch; dispatching with `environment: development` deploys any branch to dev by hand (that branch's own `deploy.yml` runs). Files the plan stage changes reach later stages only through the `release-overlay` artifact, so never change build inputs in a later stage. The push trigger lists the paths the plan job detects: a new image input joins both, or pushes changing only it never start a run.
- Anything that changes a baked-in file (e.g. firmware) must dispatch `deploy.yml`. The bundled firmware version is read from `firmware/main/main.ino` `FIRMWARE_VERSION` by the server and served via `/public/version`. `esp32-latest.json` (size, SHA-256) sits next to the bundled binary; dev deploys rewrite it for the swapped dev binary, or the browser flasher refuses it.
- The web image rebuilds only when its change filter matches: add any new file the image copies to that filter. A new file the Pi bundle copies goes in `BUNDLE_SOURCES` in `pi-release.yml`.
- A release with `deploy_to_coolify` off tags the work as released, so the next release won't deploy it: bring hosted up with a forced deploy, never a rollback to that tag (rollbacks skip migrations).
- Every release workflow takes a `rollback_tag`. Desktop, firmware and mobile rebuild the tag under the next version (updaters and stores never take a lower one).
- `cli-release.yml` is dispatched by hand from master, publishes `packages/cli` to npm (Trusted Publishing; only rollbacks need `NPM_TOKEN`) and owns its version; its rollback moves npm's `latest` dist-tag. CLI installs run `docker-compose-coolify.yml` from master (or the pinned tag) plus a generated override: it has no `env_file`, so a server variable self-hosters set must be listed in its `environment`.
- `chrome-extension-release.yml` is dispatched by hand from master, only builds the store zip (uploaded by hand) and owns the extension's version in both `package.json` and `static/manifest.json`.
- `mobile-release.yml` builds iOS and Android (`platform` input); on master it also submits iOS to App Store Connect (store ids from environment variables), while Android is submitted to Google Play by hand. The mobile version is bumped by hand.
- Published clients only work with mault.xyz: each app's server address is fixed at build time (`MAULT_DESKTOP_APP_URL`, `MOBILE_API_URL`, `MAULT_EXTENSION_DEV_URL`), never a runtime setting, and self-hosted pages don't offer the published apps. Self-hosters build their own.
- Publishing identity is never committed (`MAULT_DESKTOP_APP_ID`, mobile bundle ids, `EAS_PROJECT_ID`, gitignored `packages/mobile/eas.json`).
- `scripts/load-test.mjs` (`pnpm load-test --help`) sends only GET requests and refuses any remote instance whose version has no `-dev.` suffix; keep its app start in step with the requests Home sends.
- Better Stack monitors are owned by `scripts/better-stack-uptime.mjs` (`pnpm uptime:sync`).
