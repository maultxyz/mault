# @magic-vault/desktop

The Mault desktop app for Windows and Linux: an Electron shell that loads the hosted web app (never a bundled copy) and adds what a browser can't do well, through the `window.maultDesktop` bridge:

- Native card recognition and text reading (onnxruntime-node in a utility process)
- Windows document scanners (WIA, through the NAPS2-based `scanner-helper`)
- Serial port picking, close to tray, thumbnail and tray scanner buttons, and auto updates
- Discord Rich Presence, for people who turn it on under Account

Download it from the [`desktop-latest` release](https://github.com/maultxyz/mault/releases/tag/desktop-latest) or [mault.xyz/download](https://mault.xyz/download).

## Run it

```bash
pnpm --filter @magic-vault/desktop start
```

An unpackaged run loads `http://localhost:5173` (run `pnpm dev` first); `MAULT_URL` picks another address. Packaged builds ignore `MAULT_URL`: they only load the address built into them, which is mault.xyz, or mault.dev on the dev channel.

| Command | What it does |
| --- | --- |
| `pnpm --filter @magic-vault/desktop build` | Builds the main and preload code with tsup |
| `pnpm --filter @magic-vault/desktop scanner-helper` | Builds the Windows document scanner helper |
| `pnpm --filter @magic-vault/desktop dist` | Builds installers with electron-builder into `release/` |

## Discord Rich Presence

Set `MAULT_DESKTOP_DISCORD_APP_ID` to the application ID of a Discord application (its name is what Discord shows after "Playing"). Unpackaged runs read it from the root `.env`, builds bake it in, and releases take it from the `DESKTOP_DISCORD_APP_ID` variable. Without it the setting stays hidden.

## Your own server

The published app only works with mault.xyz. To use a desktop app with your own server, build one with its address and your own identity:

```bash
MAULT_DESKTOP_APP_URL=https://mault.example.com \
MAULT_DESKTOP_APP_ID=com.example.mault \
MAULT_DESKTOP_RELEASE_REPOSITORY=your-name/your-fork \
pnpm --filter @magic-vault/desktop dist
```

The release repository is where your build looks for updates, so it must be your own.

## Release

[Desktop Release](../../.github/workflows/desktop-release.yml) runs nightly on master and skips the build when the shell hasn't changed. It can also be dispatched by hand (`bump`, or `rollback_tag` to rebuild an older `desktop-vX.Y.Z` as the next version). Installed apps update from the release it publishes. Publishing and signing identity comes from `MAULT_DESKTOP_*` variables and is never committed.
