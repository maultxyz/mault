# @magic-vault/tutorials

Makes captioned tutorial videos of the web app (Playwright records, Remotion renders) and the App Store, Google Play and Chrome Web Store images. English only, never deployed.

```bash
pnpm --filter @magic-vault/tutorials browsers          # once: installs Chromium
pnpm --filter @magic-vault/tutorials sign-in           # saves a signed-in session
pnpm --filter @magic-vault/tutorials tutorial <name>   # records and renders one tutorial
pnpm --filter @magic-vault/tutorials store-images      # store listing images
pnpm --filter @magic-vault/tutorials test
```

Output goes to `out/`. Claude Code's `tutorial` skill covers the full workflow.
