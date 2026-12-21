# Mault

[![Release](https://github.com/maultxyz/mault/actions/workflows/deploy.yml/badge.svg?branch=master)](https://github.com/maultxyz/mault/actions/workflows/deploy.yml)
[![Build Check](https://github.com/maultxyz/mault/actions/workflows/build-check.yml/badge.svg?event=pull_request)](https://github.com/maultxyz/mault/actions/workflows/build-check.yml)
[![Firmware PR Check](https://github.com/maultxyz/mault/actions/workflows/firmware-pr-check.yml/badge.svg?event=pull_request)](https://github.com/maultxyz/mault/actions/workflows/firmware-pr-check.yml)
[![Pi Release](https://github.com/maultxyz/mault/actions/workflows/pi-release.yml/badge.svg?branch=master)](https://github.com/maultxyz/mault/actions/workflows/pi-release.yml)
[![Desktop Release](https://github.com/maultxyz/mault/actions/workflows/desktop-release.yml/badge.svg?branch=master)](https://github.com/maultxyz/mault/actions/workflows/desktop-release.yml)
[![Firmware Release](https://github.com/maultxyz/mault/actions/workflows/firmware-release.yml/badge.svg?branch=master)](https://github.com/maultxyz/mault/actions/workflows/firmware-release.yml)
[![Mobile Release](https://github.com/maultxyz/mault/actions/workflows/mobile-release.yml/badge.svg?branch=master)](https://github.com/maultxyz/mault/actions/workflows/mobile-release.yml)
[![CLI Release](https://github.com/maultxyz/mault/actions/workflows/cli-release.yml/badge.svg?branch=master)](https://github.com/maultxyz/mault/actions/workflows/cli-release.yml)
[![Chrome Extension Release](https://github.com/maultxyz/mault/actions/workflows/chrome-extension-release.yml/badge.svg?branch=master)](https://github.com/maultxyz/mault/actions/workflows/chrome-extension-release.yml)
[![Card Catalog Sync](https://github.com/maultxyz/mault/actions/workflows/card-catalog-sync.yml/badge.svg?branch=master)](https://github.com/maultxyz/mault/actions/workflows/card-catalog-sync.yml)
[![Price Sync](https://github.com/maultxyz/mault/actions/workflows/price-sync.yml/badge.svg?branch=master)](https://github.com/maultxyz/mault/actions/workflows/price-sync.yml)
[![npm](https://img.shields.io/npm/v/@maultxyz/mault?label=%40maultxyz%2Fmault)](https://www.npmjs.com/package/@maultxyz/mault)

An open-source trading card scanner and physical sorter. A camera identifies each card with on-device image embeddings, a rule engine picks its bin, and a feeder plus servo modules drop it there. Collections, storage boxes, prices, stats, trading and selling live in the same app.

Supports Magic: The Gathering, Pokemon, Yu-Gi-Oh, One Piece, Lorcana, Gundam, Flesh and Blood, Riftbound, Grand Archive, Star Wars: Unlimited, Cyberpunk and Sorcery: Contested Realm.

Database hosting is supported by [Neon](https://neon.com).

<a href="https://neon.com"><img src="packages/web/public/sponsor/neon-logo.svg" alt="Neon" height="48"></a>

## Documentation

| Guide | What it covers |
| --- | --- |
| [mault.xyz](https://mault.xyz) | The hosted app |
| [Feature guides](https://mault.xyz/features) | How each feature works, step by step |
| [Build guide](https://mault.xyz/build) | Bill of materials, wiring and assembly of the sorter |
| [Self-hosting guide](https://mault.xyz/self-host) | Running your own Mault, including Coolify and the Raspberry Pi |
| [Downloads](https://mault.xyz/download) | Desktop app, Raspberry Pi image and other downloads |
| [API guide](https://mault.xyz/features#api) | REST API, API keys and webhooks ([reference site](packages/api-docs/README.md)) |
| [Printable sorter](https://makerworld.com/en/models/3066180-tcg-card-sorting-machine) | 3D print files on MakerWorld |

## Releases

| What | Where to get it | Built by |
| --- | --- | --- |
| Web app and API (Docker images) | [`ghcr.io/maultxyz/mault-*`](https://github.com/orgs/maultxyz/packages?repo_name=mault), [version tags](https://github.com/maultxyz/mault/tags) | [Release](.github/workflows/deploy.yml) |
| Self-hosting CLI | [`@maultxyz/mault` on npm](https://www.npmjs.com/package/@maultxyz/mault) | [CLI Release](.github/workflows/cli-release.yml) |
| Raspberry Pi | [Latest](https://github.com/maultxyz/mault/releases/tag/pi-latest) ([SD image](https://github.com/maultxyz/mault/releases/download/pi-latest/mault-pi.img.xz)), [dev pre-release](https://github.com/maultxyz/mault/releases/tag/pi-dev), [all versions](https://github.com/maultxyz/mault/releases?q=pi-v&expanded=true) | [Pi Release](.github/workflows/pi-release.yml) |
| Desktop app | [Latest](https://github.com/maultxyz/mault/releases/tag/desktop-latest) ([Windows](https://github.com/maultxyz/mault/releases/download/desktop-latest/MAULT-windows.exe), [Linux](https://github.com/maultxyz/mault/releases/download/desktop-latest/MAULT-linux.AppImage)) | [Desktop Release](.github/workflows/desktop-release.yml) |
| Sorter firmware | [All versions](https://github.com/maultxyz/mault/releases?q=firmware&expanded=true) (or flash from the app) | [Firmware Release](.github/workflows/firmware-release.yml) |
| Chrome extension (Mault Pricing Tool) | [All versions](https://github.com/maultxyz/mault/releases?q=chrome-extension&expanded=true) | [Chrome Extension Release](.github/workflows/chrome-extension-release.yml) |
| Mobile app (iOS) | App Store | [Mobile Release](.github/workflows/mobile-release.yml) |
| Card catalogs for self-hosted installs | [`card-catalogs`](https://github.com/maultxyz/mault/releases/tag/card-catalogs) (updated nightly) | [Card Catalog Sync](.github/workflows/card-catalog-sync.yml) |

## Packages

| Package | What it is |
| --- | --- |
| [`packages/server`](packages/server/README.md) | Hono API, Drizzle schema, auth, card sync, prices and scan matching |
| [`packages/web`](packages/web/README.md) | React web app: marketing pages, scanner, calibration, collections, admin |
| [`packages/shared`](packages/shared/README.md) | Types, schemas, rule engine, vision and serial protocol used by every app |
| [`packages/mobile`](packages/mobile/README.md) | Expo iOS and Android app |
| [`packages/desktop`](packages/desktop/README.md) | Electron shell around the web app, with native vision and document scanners |
| [`packages/cli`](packages/cli/README.md) | `npx @maultxyz/mault`, the self-hosting setup wizard |
| [`packages/chrome-extension`](packages/chrome-extension/README.md) | Mault Pricing Tool: lists inventory on TCGplayer |
| [`packages/bot`](packages/bot/README.md) | Discord bot |
| [`packages/shortener`](packages/shortener/README.md) | Optional link shortener |
| [`packages/api-docs`](packages/api-docs/README.md) | Scalar reference site for the public API |
| [`packages/tutorials`](packages/tutorials/README.md) | Captioned tutorial videos and store images (never deployed) |

Outside `packages/`:

| Folder | What it is |
| --- | --- |
| [`firmware`](firmware/README.md) | Sorter sketch for Arduino and ESP32 and its [wire protocol](firmware/PROTOCOL.md) |
| [`scripts/pi`](scripts/pi/README.md) | Raspberry Pi and Orange Pi installer, services and helpers |
| `3d model` | Fusion 360 and STEP source of the sorter |
| `drizzle` | Generated SQL migrations |

## Quick start

Run your own server with Docker:

```bash
npx @maultxyz/mault setup
```

Develop locally (Node.js, pnpm 9, and a Postgres with pgvector, see [server](packages/server/README.md#setup)):

```bash
pnpm install
cp .env.neon.example .env      # or .env.docker.example for local auth
pnpm --filter @magic-vault/server db:migrate
pnpm dev                       # web :5173, API :3001, API docs :5174
```

[`CONTRIBUTING.md`](CONTRIBUTING.md) covers the development workflow and database changes, and [`CLAUDE.md`](CLAUDE.md) records the project's conventions.

## How it works

1. The feeder pushes a card from the hopper under the camera and waits for it to settle.
2. The client finds the card's corners, dewarps it and embeds it with [CollectorVision](https://github.com/HanClinto/CollectorVision)'s corner detector and Milo embedder (ONNX, in the browser, desktop app or phone).
3. The server compares the embedding with its in-memory index of every card. When printings look alike, OCR of the name, set and number breaks the tie; weak matches are flagged for review.
4. The collection's active preset picks the bin, and the client tells the sorter which module and direction to use over USB, Bluetooth or Wi-Fi.

## Licensing

| Component | License |
| --- | --- |
| Software source code | GPL-3.0 |
| 3D models (`3d model/`) | CC BY-NC-SA 4.0 |

See the `LICENSE` file in each directory for the full terms.
