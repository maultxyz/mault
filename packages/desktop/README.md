# @magic-vault/desktop

The Mault desktop app for Windows and Linux: an Electron shell that loads the hosted web app (never a bundled copy) and adds what a browser can't do well, through the `window.maultDesktop` bridge:

- Native card recognition and text reading (onnxruntime-node in a utility process)
- Windows document scanners (WIA, through the NAPS2-based `scanner-helper`)
- Serial port picking, close to tray, thumbnail and tray scanner buttons, and auto updates

Download it from the [`desktop-latest` release](https://github.com/maultxyz/mault/releases/tag/desktop-latest) or [mault.xyz/download](https://mault.xyz/download).

## Run it

```bash
pnpm --filter @magic-vault/desktop start
```

An unpackaged run loads `http://localhost:5173` (run `pnpm dev` first); packaged builds load mault.xyz, or dev.mault.xyz on the dev channel. `MAULT_URL` overrides both.

| Command | What it does |
| --- | --- |
| `pnpm --filter @magic-vault/desktop build` | Builds the main and preload code with tsup |
| `pnpm --filter @magic-vault/desktop scanner-helper` | Builds the Windows document scanner helper |
| `pnpm --filter @magic-vault/desktop dist` | Builds installers with electron-builder into `release/` |

## Release

[Desktop Release](../../.github/workflows/desktop-release.yml) runs nightly on master and skips the build when the shell hasn't changed. It can also be dispatched by hand (`bump`, or `rollback_tag` to rebuild an older `desktop-vX.Y.Z` as the next version). Installed apps update from the release it publishes. Publishing and signing identity comes from `MAULT_DESKTOP_*` variables and is never committed.
