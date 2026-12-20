# Mault

An open-source trading card scanner and physical sorter. A camera identifies each card with on-device image embeddings, a rule engine picks its bin, and a feeder plus servo modules driven by an Arduino or ESP32 drop it there. Collections, storage boxes, prices, stats and integrations live in the same app.

- Hosted app: [mault.xyz](https://mault.xyz)
- Printable sorter: [MakerWorld](https://makerworld.com/en/models/3066180-tcg-card-sorting-machine)
- Build guide (BOM, wiring, assembly): `/build` in the app

Database hosting is supported by [Neon](https://neon.com).

<a href="https://neon.com"><img src="packages/web/public/sponsor/neon-logo.svg" alt="Neon" height="48"></a>

## Supported games

Magic: The Gathering, Pokemon, Yu-Gi-Oh, One Piece, Lorcana, Gundam, Flesh and Blood, Riftbound, Grand Archive, Star Wars: Unlimited, Cyberpunk, Sorcery: Contested Realm.

Each game is a pluggable adapter (`packages/server/src/lib/adapters/<game>/`) plus a `Game` row in the admin Games Manager, whose field definitions drive rules, sorting, filters and notifications for that game.

## How it works

1. The feeder pushes a card from the hopper into the camera's calibrated scan region and waits for it to settle at the IR sensor.
2. The client finds the card's four corners, dewarps it and embeds it with [CollectorVision](https://github.com/HanClinto/CollectorVision)'s corner detector and Milo embedder (ONNX, in the browser or on the phone). If the client can't run the models, the server embeds the image instead.
3. The server finds the closest cards by comparing the embedding against its in-memory index of every card vector (stored in Postgres with pgvector). When printings look alike, OCR of the name, set and number breaks the tie; weak matches are flagged for review.
4. The collection's active bin preset decides the bin (rules, auto-assign, repack, alphabetical, chaos, pick lists, overflow and copy limits), client-side.
5. The client tells the sorter which module and direction to use, over USB serial, Bluetooth or Wi-Fi, and saves the scan in parallel.

## Features

**Scanning**

- Webcam scanning in the browser, or a paired phone used as the camera (QR pairing)
- Several sorters from one browser tab, each with its own camera and collection
- Multi-language scanning, OCR tie-breaking, a review mode for low-confidence matches and one-click corrections
- Offline-tolerant saves: scans queue in IndexedDB and retry until the server accepts them

**Sorting**

- Bin presets per collection with and/or rule trees over each game's own fields, plus override bins that win over ordinary ones
- Auto bin assignment, repack building, alphabetical drill-down, chaos sort, overflow bins, copy limits and decklist pick lists
- Custom sounds played when matching cards are sorted

**Collections and value**

- Multiple organizations and collections, with roles, invites and an audit log
- Storage locations: empty a bin into a box and Mault records each card's position, searchable and exportable as CSV
- Prices from TCGplayer, Cardmarket and Card Kingdom, with per-org price source and condition multipliers
- Stats, a leaderboard and live remote monitoring (or a shareable read-only monitor link)

**Integrations**

- Discord bot: `/link` a server to an org, `/stats` for collection stats; scan, alert and rule-based channels are configured in Settings > Integrations
- Public REST API with org API keys and signed webhooks, following Scryfall's conventions ([docs/public-api.md](docs/public-api.md), reference site in `packages/api-docs`)

**Hardware**

- Calibration for servos, feeder, bin heights, routes and the camera's scan region, with a guided tour
- In-browser firmware flashing, firmware feature gating, device self-test and session locks
- Wi-Fi remote control for ESP32 boards, relayed through the server
- Native iOS/Android app ([packages/mobile](packages/mobile/README.md)) that scans with the phone camera and drives a sorter over Bluetooth

**Plans**

- Free and Business tiers (Stripe), with features and limits editable in Admin > Plans

## Repository layout

```
packages/
├── shared/    @magic-vault/shared    types, constants, zod schemas, rule engine, vision + serial protocol (no build step)
├── server/    @magic-vault/server    Hono API, Drizzle schema, auth providers, sync and price jobs
├── web/       @magic-vault/web       React SPA: landing, build guide, scanner, calibration, admin
├── mobile/    @magic-vault/mobile    Expo iOS/Android app
├── bot/       @magic-vault/bot       Discord bot, talks to the server over HTTP only
└── api-docs/  @magic-vault/api-docs  Scalar reference for the public API (openapi.json)
firmware/      Sorter sketch (firmware/main/*.ino) and wire protocol (firmware/PROTOCOL.md)
3d model/      Fusion 360 / STEP source and printable .3mf
drizzle/       Generated SQL migrations
docs/          Public API guide, foil detection
docker/        Web container start-up script (runtime env.js)
scripts/       Release and version helpers, plus scripts/pi for a Raspberry Pi host
.github/       Build check, deploy, firmware PR check and firmware release workflows
```

`CLAUDE.md` records the project's conventions and invariants; `CONTRIBUTING.md` covers the dev workflow and database changes.

## Stack

- **Web**: React 19, Vite, React Router v7, Tailwind CSS 4, TanStack Query, React Hook Form + Zod, onnxruntime-web
- **Server**: Hono 4, Drizzle ORM, PostgreSQL with pgvector (Neon or self-hosted), onnxruntime-node (PaddleOCR text detection and recognition)
- **Mobile**: Expo, React Native, onnxruntime-react-native, BLE
- **Auth**: `AUTH_PROVIDER=neon` ([Neon Auth](https://neon.com), JWT via JWKS) or `local` ([own-auth](https://own-auth.com), bearer sessions in your own Postgres)
- **Hardware**: Arduino Uno R4 Minima / R4 WiFi or ESP32(-S3), PCA9685 servo driver, SG90 servos
- **Monorepo**: pnpm workspaces + Turborepo

## Getting started

### Self-hosting with the setup command

On any machine with Docker (Compose v2) and Node.js 20+, run:

```bash
npx @maultxyz/mault setup
```

It checks Docker, then asks:

- **Where to keep data:** Postgres on this machine, or [Neon](https://neon.com) (it shows the three Neon steps and runs the migrations for you).
- **How people open Mault:** your home network, your own domain (HTTPS from Caddy), or behind a reverse proxy you already run.
- **Which card games and languages to install**, from the [published catalogs](#published-catalogs-for-self-hosted-installs). They arrive ready to scan.
- **Extras:** daily card and price updates and at what hour, email through Resend (built-in database only), a Discord bot, Mault's public website (off by default, so `/` opens the app), which data to keep (Admin's Data and storage switches), and which features are on (all by default, or chosen one by one; Admin's Feature flags).

It writes `.env` (with generated secrets), `mault.json`, `docker-compose.yml` (the published images) and `docker-compose.override.yml` into the folder you pick (`mault` by default), starts everything, installs your card games and prints the address to open. The first account becomes platform admin. Rerun `setup` to change an answer: secrets, accounts and cards are kept.

Run the other commands inside that folder, or add `--dir <folder>`:

| Command | What it does |
| --- | --- |
| `npx @maultxyz/mault status` | Shows what is running |
| `npx @maultxyz/mault logs [service]` | Follows the logs (`server`, `web`, `postgres`, `jobs`) |
| `npx @maultxyz/mault start` / `stop` | Starts or stops every service |
| `npx @maultxyz/mault catalogs` | Adds card games or languages (`catalogs update`, `catalogs list`) |
| `npx @maultxyz/mault update` | Installs the newest Mault and restarts (`--tag v1.2.3` pins a version) |
| `npx @maultxyz/mault backup [file]` | Saves the built-in database to a file |
| `npx @maultxyz/mault uninstall` | Deletes Mault: containers, images, the built-in database and setup's files |

The guide at [mault.xyz/self-host](https://mault.xyz/self-host) walks through the same steps and also covers Coolify and the Raspberry Pi. The CLI lives in `packages/cli` and is published to npm by `cli-release.yml`.

### Development setup

Mault needs Postgres with pgvector and an identity provider, picked with `AUTH_PROVIDER` / `VITE_AUTH_PROVIDER`:

- **`neon`** (default, recommended for self-hosting): a hosted [Neon](https://neon.com) project. The free tier is enough. You get point-in-time restore instead of managing Postgres backups, plus email verification, password editing and social sign-in through Neon Auth.
- **`local`**: fully self-hosted, with no outside services; you back up Postgres yourself. `docker-compose.yml` runs Postgres, the API, the web app and the API docs. A Raspberry Pi can host the same local-auth app from a prebuilt SD image or release bundle ([Raspberry Pi](#Raspberry-Pi-and-Orange-Pi-Zero-4)).

`MAULT_HOSTING` / `VITE_MAULT_HOSTING` say whose instance it is, separately from the identity provider: `self` for your own install, `hosted` only for mault.xyz (billing, pricing pages, linked Pis, match validation and the stats-sync receiver). Unset means `hosted` with `neon` and `self` with `local`, so **set `MAULT_HOSTING=self` when self-hosting with Neon**. In Docker the web container also picks up `MAULT_HOSTING`, so one variable is enough there.

Both read one `.env` in the repo root:

```bash
cp .env.neon.example .env      # Neon
cp .env.docker.example .env    # local
```

### Neon

1. Create a project at [console.neon.tech](https://console.neon.tech) and run `CREATE EXTENSION IF NOT EXISTS vector;`.
2. Enable **Neon Auth** (Dashboard > Auth) **before** migrating: the RLS policies use its `authenticated` role and `auth.user_id()`.
3. Set `DATABASE_URL` (pooled), `NEON_AUTH_URL` and `VITE_NEON_AUTH_URL` (same URL) and `VITE_NEON_DATA_API_URL`. For Delete account, also set `NEON_API_KEY`, `NEON_PROJECT_ID` and `NEON_BRANCH_ID` (the API deletes the sign-in identity through Neon's management API, which also ends the user's sessions); without them the option stays hidden.
4. Migrate and run:
   ```bash
   pnpm install
   pnpm --filter @magic-vault/server db:migrate
   pnpm dev        # web :5173, API :3001, API docs :5174
   ```

### Local

1. In `.env`, set `POSTGRES_PASSWORD`, `OWN_AUTH_TOKEN_PEPPER`, `IMPERSONATION_SECRET`, and `MONITOR_LINK_SECRET` (`openssl rand -hex 32` each).
2. `docker compose up -d`, then open `http://localhost:8080` and sign up. The first account becomes platform admin with a "Home" organization.
3. Install a game: run `docker compose exec server sh -c 'DATABASE_URL=postgresql://mault:$POSTGRES_PASSWORD@postgres:5432/mault DATABASE_SSL=false node packages/server/dist/scripts/import-card-catalogs.js --games=mtg --languages=en'` for a [published catalog](#published-catalogs-for-self-hosted-installs), or add a game in `/app/admin` and sync it. Scans can't match until one is installed.

The `server` container runs every migration and `packages/server/src/db/bootstrap-local.sql` on start (`pnpm db:migrate-local`, idempotent). Postgres listens only on `127.0.0.1:5433`. Email verification, profile/password editing, multi-session management and social sign-in are Neon-only.

Optional: `API_URL` (public API base for `next_page` links), `SORTER_LINK_URL` (see [Wi-Fi remote](#wi-fi-remote)), `WEBHOOK_ALLOW_INSECURE_URLS=true` (webhooks to `http://` and LAN addresses; keep it off on public servers), `LOCAL_AUTH_INVITE_ONLY_SIGN_UP=true` (after the first account, sign-up only works for an email with a pending invitation; off by default, turn it on for servers reachable from the internet).

To make another user platform admin (no UI yet):

```sql
INSERT INTO platform_user_roles (user_id, role) VALUES ('<own_auth_users.id>', 'admin')
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
```

### Raspberry Pi and Orange Pi Zero 4

A Raspberry Pi or Orange Pi Zero 4 runs the sorter headlessly, either linked to a Mault account at mault.xyz or hosting the local-auth app itself (see the hosting choice below).

#### What you need

- **Board:** a Raspberry Pi 4 or 5 with a 16 GB or larger microSD card and Raspberry Pi Imager, or another arm64 board on a 64-bit Debian-based OS (such as an Orange Pi Zero 4) for the installer command.
- **Camera:** a USB webcam plugged into the board. It is the scanner camera.
- **Sorter:** either a PCA9685 servo driver and sensors wired to the board's GPIO/I2C header (no firmware needed), or an Arduino/ESP32 with Mault firmware over USB or Bluetooth (Bluetooth needs a BLE adapter).
- **Network:** Ethernet or Wi-Fi with internet access (card data, updates, linking, and `huggingface.co` for the model). Open `http://mault.local` from a device on the same network.
- **Linked boards:** a Mault account where you are an owner or admin of the organization the sorter scans into.
- **Optional:** SSH, for the [`mault` commands](#commands-on-the-board). Getting running needs only a browser.

#### Getting running

1. **Install:** flash `mault-pi.img.xz` and fill in `mault-config.txt` (Raspberry Pi 4/5), or run the installer command on another board. Details below.
2. **Linked board:** open `http://mault.local`, sign in to Mault and enter the link code it shows (also `sudo mault link`). Pick the Pi in the scanner's sorter menu, calibrate and scan.
3. **Self-hosted board:** open `http://mault.local` and sign up (the first account is platform admin), sync a game in Admin, run `sudo mault prices` once, then calibrate and scan.
4. **Keep it current:** use **Update** in the app or `sudo mault update`. OS security updates install themselves.

#### Commands on the board

Run these over SSH (`ssh <username>@mault.local`, with the username from `mault-config.txt`). `sudo mault help` prints the list.

| Command | What it does |
| ------- | ------------ |
| `sudo mault status` | Installed version and the state of each Mault service |
| `sudo mault urls` | Addresses to open Mault from on this network |
| `sudo mault version` | Installed version only |
| `sudo mault link [--wait]` | Link code, or link status once linked; `--wait` waits up to 30 s for a code |
| `sudo mault logs [api\|camera\|controller\|update\|setup]` | Recent log output, `api` by default (last 200 lines); `controller` is direct mode only, `setup` is the first-boot setup |
| `sudo mault start` / `stop` / `restart` | Control the Mault services. They start at boot on their own; `start` and `restart` print the addresses |
| `sudo mault update [--bundle FILE]` | Install the latest release, or a downloaded bundle. Refused during scans; rolls back if the new version doesn't answer |
| `sudo mault os-updates` | Turn on automatic OS security updates (already on for new installs) |
| `sudo mault sorter usb` | Use an Arduino/ESP32 over USB or Bluetooth (`PI_SORTER=0`) |
| `sudo mault sorter builtin [raspberry-pi\|orange-pi-zero4]` | Drive the sorter over GPIO/I2C (`PI_SORTER=1`) |
| `sudo mault hosting mault.xyz\|self` | Link to a Mault account, or keep cards and accounts on the board. Scanned cards don't move |
| `sudo mault prices` | Pull prices now (self-hosted; also runs daily at 04:00) |
| `sudo reboot` | Restart the board when the app asks after an OS update; wait until no scan is running |
| `sudo systemctl --user -M mault-service@ list-timers mault-prices.timer` | When the next daily price sync runs (self-hosted) |
| `sudo -u postgres pg_dump mault > mault-backup.sql` | Back up a self-hosted board's database; keep `/var/lib/mault/.env` with it |

#### How it is built and installed

Nothing is cloned or built on the board: it runs a prebuilt release built by `.github/workflows/pi-release.yml`. It runs nightly on master and can be dispatched by hand: from master it publishes `pi-v<app version>` (bundle and installer) and points the `pi-latest` release's `manifest.json` and `install.sh` at it. Each production release also builds the SD image, kept on `pi-latest`; from dev it publishes `<version>-dev.<run>` to the moving `pi-dev` pre-release, which dev installs update from. The bundle holds its own Node, the built API with its runtime dependencies, the Pi-mode web build and the Pi helpers. The scanner camera is a USB webcam plugged into the board, owned by `mault-camera.service`. Phone and computer browsers use the authenticated camera relay; they do not need browser permission to access that webcam.

**Raspberry Pi 4 or 5:** download `mault-pi.img.xz` from the `pi-latest` release and flash it with Raspberry Pi Imager (Imager offers no OS customisation for custom images). A linked board installs the newest release on its own right after it links; a self-hosted board offers updates in the app (**Update Mault**, or `sudo mault update`). Before the first boot, open the card's `bootfs` drive on any computer and fill in `mault-config.txt`: `hosting=self` to keep cards and accounts on the board (the default `hosting=mault.xyz` links it to a Mault account instead), a username and password (an administrator account), `ssh=yes` for `ssh <username>@mault.local`, and Wi-Fi details; Ethernet needs none of it. `mault-boot-config.service` applies it on every boot, erases the passwords from the file and writes the result on its `Status` line, so the same file also resets a forgotten password. On first boot, `mault-setup.service` writes secrets, creates the database (self-hosted only) and starts Mault. A self-hosted board is then ready at `http://mault.local` (or the board's IP address) from any browser on the network; a linked board shows its link code instead (`sudo mault link`).

**Quick setup (flag `piQuickSetup`):** Settings, Raspberry Pis, **Set up a Raspberry Pi** makes a one-time 12-character setup code (`pi_host_setup_codes`, valid 7 days) and, in the browser or app only, a ready `mault-config.txt` with the Wi-Fi details and `setup_code=`. The Wi-Fi password never reaches the server. `mault-boot-config.service` hands the code to the service in `/var/lib/mault-system/setup-code` and erases it from the card; the linked runtime redeems it at `POST /public/pi-link/setup-codes` with an install id kept in its state directory (a retry from the same install within an hour gets a fresh token for the same Pi), and falls back to the link code when the code is refused. Mault sees the new Pi through its first `pi_host_status` event.

**Setup hotspot:** `mault-setup-hotspot.service` (root helper `setup-hotspot.py`) waits 90 s after boot for a network. A board with Wi-Fi hardware and no network then opens an open `Mault-Setup-XXXX` network (NetworkManager shared mode on 10.42.0.1; `dnsmasq-shared.d/mault-setup.conf` answers every name with the board, and nginx sends requests on that address to the page on 127.0.0.1:8766). A phone picks the Wi-Fi (open networks allowed) and an optional setup code; the board then leaves the hotspot and joins, and comes back to the hotspot with the error if it can't. While idle, the hotspot retries saved Wi-Fi every 5 minutes, so a slow router never strands the board.

**Other arm64 boards, or an existing Raspberry Pi OS install:**

```bash
curl -fsSL https://github.com/maultxyz/mault/releases/download/pi-latest/install.sh | sudo bash
```

`install.sh` installs Postgres with pgvector, nginx, ffmpeg, the webcam tools, BlueZ and Bleak, creates the `mault-service` account, unpacks the release into root-owned `/opt/mault/releases/<version>` (`/opt/mault/current` points at the running one), installs the `mault` command and the root helpers (see [Security](#pi-security)), and runs `scripts/pi/setup.sh`. Setup writes `/var/lib/mault/.env` with `AUTH_PROVIDER=local`, `PI_HOST=1`, a generated `CARD_API_USER_AGENT` and new secrets, creates the `mault` role and database, and enables the user services under `mault-service` with linger so they start at boot. Reruns keep the saved settings. `sudo bash install.sh --bundle mault-pi-arm64.tar.gz` installs a downloaded bundle offline.

The hardware choice is `PI_SORTER=1` (the board drives the sorter through GPIO/I2C) or `PI_SORTER=0` (an Arduino/ESP32 over USB or Bluetooth). The SD image picks it on first boot: `PI_SORTER=1` when a PCA9685 answers on I2C bus 1 (the image enables I2C), else `PI_SORTER=0`. The curl installer asks, or reads `PI_SORTER` and `PI_SORTER_BOARD` from the environment (`PI_SORTER=1 PI_SORTER_BOARD=orange-pi-zero4`). Change it later with `sudo mault sorter usb` or `sudo mault sorter builtin [raspberry-pi|orange-pi-zero4]`.

The hosting choice is where cards are kept: `MAULT_HOSTING=hosted` (recommended) links the board to your Mault account at mault.xyz, and `MAULT_HOSTING=self` keeps a database and accounts on the board. The SD image reads `hosting=mault.xyz` or `hosting=self` from `mault-config.txt` on first boot (mault.xyz when the line is missing); the curl installer asks, or reads `MAULT_HOSTING` from the environment. Existing installs stay self-hosted. A hosted board runs without Postgres (it is installed but left off) and shows an 8-character code when setup finishes: enter it in Mault as an owner or admin. Opening `http://mault.local` on the same network shows a step-by-step link page with the code and a button that opens Settings, Raspberry Pis with it filled in; the code is readable only from the board's own network (including its IPv6 prefix) and only while the board is unlinked, and once linked the page shows only the link status. `sudo mault link` shows the code or the link status again, and `sudo mault hosting mault.xyz|self` switches later (cards already scanned don't move).

A board that still has a `~/mault` checkout from the old git-based installer is migrated when the installer runs with `sudo` from that user: `.env`, calibration, pending scan saves and downloaded models are copied into `/var/lib/mault`, the database is reused, and the old user services are disabled. Delete the old checkout once Mault is running.

Orange Pi Zero 4 direct mode requires a supported Zero 4 system image and the libgpiod v2 Python API (`python3-libgpiod`); setup installs and checks that API. Enable the image's `i2c0` boot overlay separately and reboot so the header TWI0 adapter is available. GPIO and I2C devices are discovered by their hardware paths.

In direct mode the Pi itself is the sorter. The API sends commands to the local controller process, which operates the PCA9685 and sensors through GPIO/I2C. Direct mode uses a single built-in sorter; additional USB, Bluetooth and Wi-Fi sorter stations are unavailable in this mode. The web app automatically attaches its built-in sorter controls through authenticated `/pi-sorter` access without an automatic mechanical test. Multiple browsers share the server's controller connection; commands and replies are coordinated centrally. A scan reserves hardware-changing commands, and competing motion or configuration commands return busy. Viewing the app from another device does not take control away. Calibration is stored in `/var/lib/mault/.pi-controller/calibration.json`; setup writes absolute `PI_CONTROLLER_CONFIG` and `PI_CONTROLLER_SOCKET` paths into `.env`. The Python controller uses the existing serial command protocol and updates with the app; it does not require firmware flashing. Native mobile connections remain BLE or Wi-Fi relay connections.

Linux and Pi installations with external sorters use `PI_HOST=1` with `PI_SORTER=0`; USB and host Bluetooth connections do not require GPIO control. Use the sorter menu to connect an attached USB sorter as another station, then choose its camera from the camera menu. Each station keeps its own device calibration, collection and camera preference, just as it does with browser-connected hardware. USB sorters can stay connected while you switch station tabs. Identical cameras are distinguished by their Linux device IDs; stable USB by-id paths are used when available. The helper keeps each camera's stream, frame buffer and focus settings separate.

Headless scanning runs one session per organization. Stop that session before switching its hardware pair; starting the next scan passes the station's selected controller and camera to the API, which continues using that pair if the browser closes. A missing selected device produces an error instead of selecting another sorter or camera. Native mobile sorter connections remain BLE and Wi-Fi; Pi hardware selection is available in desktop and mobile browsers.

| Service            | Role                                                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `nginx` (system)   | Serves the web app on ports 80 and 8080 and proxies `/api` to the API, including `/api/pi-camera`      |
| `mault-api`        | API on `127.0.0.1:3001`; runs migrations on start                                                     |
| `mault-camera`     | `scripts/pi/camera-ctl.py` on `127.0.0.1:8765`. This process owns the USB webcam                       |
| `mault-controller` | Direct mode only: local Python GPIO/I2C controller, started and stopped with the API                   |
| `mault-prices`     | Daily price sync at 04:00 (timer)                                                                      |

The `mault-*` units are systemd user services of `mault-service`. The API binds only to localhost; HTTP and WebSocket requests reach it through nginx. Other deployments keep the existing API bind address unless `API_HOST` is configured. The web app in the bundle runs in Pi mode (`VITE_PI_HOST=true` in its `env.js`): `/` goes straight to sign-in and the marketing and legal pages are left out.

The board's commands are listed under [Commands on the board](#commands-on-the-board).

Admins can also update from the app's update banner (**Update Mault**), which asks the root updater (`mault-update.path` and `mault-update.service`) to run `/usr/local/lib/mault/run-update.sh`. The app can only request an update, never choose what gets installed: the updater downloads the bundle named in the manifest its `release.json` points at (`pi-latest` or `pi-dev`), checks its SHA-256, unpacks it next to the running release, stops the services, switches `/opt/mault/current`, re-renders the units and starts them. If the new version does not answer, it switches back to the previous release. Boards install whatever version the manifest names, so dispatching Pi Release from master with `rollback_tag: pi-vX.Y.Z` moves every board back to that release. It keeps the running and previous releases. Finish scanning, disconnect the sorter and stop any database sync first; the API refuses browser updates otherwise. Settings, accounts and saved cards stay in place, and database migrations run when the API starts.

The operating system patches itself: the installer turns on `unattended-upgrades` for Debian security fixes and the Raspberry Pi archive (kernel, firmware), installed daily without rebooting, so a scan is never cut off. When an update needs a restart (Debian's `/run/reboot-required`, or a kernel installed since boot), admins see a banner in the app asking them to run `sudo reboot` when no scan is running; Mault starts again on its own. Mault updates only cover Mault and the Node runtime it bundles (each Pi release ships the newest Node of its major version). Boards installed before this was added turn it on with `sudo mault os-updates` or their next `sudo mault update`.

<a id="pi-security"></a>**Security.** The API faces the network as `mault-service`, so nothing root runs is within that account's reach:

| Path                         | Holds                                                                                              |
| ---------------------------- | -------------------------------------------------------------------------------------------------- |
| `/opt/mault`                 | Releases and the `current` link, root-owned and read-only to the service                           |
| `/usr/local/sbin/mault`      | The `mault` command (a root-owned copy, not a link into a release)                                 |
| `/usr/local/lib/mault`       | Root helpers that never run from a release: boot settings, OS updates, the root updater and the release check |
| `/var/lib/mault-system`      | Root state (setup marker, update state and log); `requests/` is the app's update drop box           |
| `/var/lib/mault`             | The service account's own data (`.env`, calibration, logs); root never reads or writes it directly  |

Before root runs anything from a release, `trusted-tree.py` checks that every directory leading to it, the `current` link and every file under `scripts/pi` are root-owned and not writable by anyone else, and refuses otherwise. Root scripts pin `PATH` and run Python with `-I`, so nothing is picked up from the working directory or the environment. Anything that reads the service's files, renders its units or runs Node runs as `mault-service`.

If installation stops with `/opt is writable by group or others`, run `sudo chmod go-w -- /opt`, then rerun the installer command below. This changes only `/opt` itself. Mault requires its parent directories to be root-owned without group or other write access; the installer checks the parents of releases, service data, root helpers, root state and system configuration before changing packages or releases. It reports independent permission problems together, with repair commands, instead of stopping at the first directory.

**Upgrading boards on Pi release 1.0.209 or older.** Those releases were writable by `mault-service`, so they can't be trusted to switch themselves over. Run the newest installer once over SSH instead of `sudo mault update`:

```bash
curl -fsSL https://github.com/maultxyz/mault/releases/download/pi-latest/install.sh | sudo bash
```

It deletes the old releases and the old `/usr/local/bin/mault` link without running or adopting them, then installs a fresh release; settings, accounts, saved cards and calibration in `/var/lib/mault` stay. Until then, `sudo mault update` and the app's update button refuse and point to this command.

The API log is at `/var/lib/mault/.local/state/mault/api.log` (`sudo mault logs`), including scan failures and feed commands.

Open `http://mault.local` (or port 8080) from another computer to scan. That browser is not on localhost, so while `PI_HOST` is on it uses the Pi's webcam stream and the sorter plugged into the Pi. The scan loop runs in the API: feed, wait the capture settle delay once, take the photo, match, and route. The camera helper owns the webcam, and the API owns the sorter during a scan. Camera preview and focus control require signing in to an organization.

The API reports a Pi host when `PI_HOST=1`, and also when `/proc/device-tree/model` contains `Raspberry Pi` and `PI_HOST` is unset. `PI_HOST=0` turns the remote-browser behavior off. Hosted boards get `MAULT_LINK_URL` (the bundle's `release.json` `linkUrl`: `https://mault.xyz/api` for releases, `https://dev.mault.xyz/api` for `pi-dev` builds; set it in the environment at install time to link to another server) and run a slim API (`dist/pi-link.js`) with no local database: `run-api.sh` skips Postgres and migrations and price sync does nothing. `WEBCAM_DEVICE` selects a specific `/dev/video*` node when the helper should not pick one itself.

On a self-hosted board, sign up on the Pi's page. The first account is the platform admin. Add a game in Admin and sync it before scanning. On a Pi host, **Start on this computer** uses the remote computer's browser to vectorize missing card images for the bulk database sync. Keep that admin page open while it works; the cards-at-a-time control sets its concurrency. Live scans still identify cards on the Pi.

If a bin fills or all repack packs are complete, scanning pauses with the current card retained. Empty the relevant bins in the app, then resume. The API reloads rules, capacities, and bin contents before routing that card. Presets with **skip saving** use the existing sort-only path. Stopping a scan may leave a card in the sorter; remove it before starting another session.

On Linux/Pi hosts with `PI_SORTER=0`, the connection menu offers Bluetooth when BlueZ and the system Python Bleak package are installed and an adapter is present. A powered-off adapter shows a disabled status; enable it with the host's Bluetooth settings. Open Connect Bluetooth to search for nearby sorters advertising the Nordic UART BLE service, then select the sorter. Discovery is on demand, never continuous. The API owns the Bluetooth connection, so this works from remote browsers (including Firefox) and headless scans. USB and Bluetooth connections use the same per-device ownership checks; a missing or disconnected Bluetooth sorter never falls back to another device. Keep the ESP32 nearby and advertising, and disconnect other clients before connecting. Available simultaneous connections depend on the adapter. GPIO mode remains a single built-in sorter and does not expose Bluetooth.

The installer always installs `bluez` and `python3-bleak` and enables the Bluetooth service; the helper uses `/usr/bin/python3`. The default BlueZ adapter must support BLE. Ordinary non-host browser Bluetooth still uses Web Bluetooth and the browser computer's adapter, with its browser/platform requirements; native mobile BLE remains unchanged.

To build a bundle yourself, run `scripts/pi/build-bundle.sh --version <x.y.z> --manifest-url <url> --out <dir>` on linux-arm64 with the Dockerfiles' Node and pnpm.

### Running pieces individually

```bash
pnpm --filter @magic-vault/server dev
pnpm --filter @magic-vault/web dev
pnpm dev:bot                                   # Discord bot (excluded from pnpm dev)
pnpm --filter @magic-vault/mobile start        # Expo dev server, see packages/mobile/README.md
pnpm build                                     # server (tsup) + web (tsc -b, vite build)
pnpm --filter @magic-vault/web lint
```

There are no automated tests; the web build's `tsc -b` is the type check.

## Database

```bash
pnpm --filter @magic-vault/server db:generate  # migration from schema.ts changes
pnpm --filter @magic-vault/server db:migrate   # apply migrations
pnpm --filter @magic-vault/server db:push      # local iteration only
pnpm --filter @magic-vault/server db:studio
```

These target whatever `DATABASE_URL` points at. Read `CONTRIBUTING.md` before shipping a migration; Drizzle orders migrations by journal timestamp, so check them after merging branches.

## Deleted items

Deleting a collection, preset, sorter, storage location or similar item only hides it, so it can be restored. `node packages/server/dist/scripts/purge-deleted-items.js` permanently removes items deleted more than 7 days ago, including a deleted collection's cards and scan images. Nothing runs it automatically; schedule it daily if you want deleted items cleaned up. `--dry-run` only prints what would be removed.

## Prices

`node packages/server/dist/scripts/sync-prices.js` pulls TCGplayer prices and SKU ids for the TCGplayer CSV export (via TCGTracking), Cardmarket and Card Kingdom, downloading only what changed. Nothing runs it automatically.

- **Once a day is enough.** TCGplayer prices only re-download sets TCGTracking reports as changed, and the Card Kingdom step skips any run within 20 hours of its last pull.
- **No automatic retries.** A failed run waits for the next daily run.
- **First run:** after your first game sync, run it once by hand. Cards have no price until then. `--force` re-downloads everything; use it sparingly.
- **Only some games:** `--games=mtg` (comma-separated game keys) limits every source and the price refresh to those games; Card Kingdom only runs when a listed game uses it.
- Set `CARD_API_USER_AGENT` to a name unique to your install: a source that blocks a name blocks every install using it.

Installs made with the setup command already run it daily in their `jobs` container. Docker Compose from a checkout, with `crontab -e` (replace `/opt/mault` with your `docker-compose.yml` folder):

```cron
0 4 * * * cd /opt/mault && docker compose exec -T server sh -c 'if [ "$AUTH_PROVIDER" = local ]; then export DATABASE_URL="${DATABASE_URL:-postgresql://mault:$POSTGRES_PASSWORD@postgres:5432/mault}" DATABASE_SSL="${DATABASE_SSL:-false}"; fi; exec node packages/server/dist/scripts/sync-prices.js' >> /var/log/mault-prices.log 2>&1
```

Coolify: see step 5 under [Coolify](#coolify). Outside Docker: `pnpm --filter @magic-vault/server build`, then schedule the command from the repo root with the `.env` values in its environment.

## Card catalogs

`pnpm --filter @magic-vault/server sync:catalogs` runs the card sync (the same worker the admin page starts) in its own process against `DATABASE_URL`, one game and language after another, so the server does none of the work. `--games=mtg,pokemon` and `--languages=en` limit it, `--force` force-resyncs. A running server picks the new cards up within a minute.

`.github/workflows/card-catalog-sync.yml` runs it nightly on a GitHub runner. It needs the `DATABASE_URL` secret in the `production` environment and, optionally, a `CARD_API_USER_AGENT` variable. Run it by hand to limit it to some games or languages; `publish_only` skips the sync and only publishes.

### Published catalogs for self-hosted installs

After the sync, the same workflow publishes every catalog to the `card-catalogs` GitHub release, so self-hosted installs never call the card APIs or embed card images themselves:

- `manifest.json` lists, per game, a `game-<key>-<hash>.json.gz` (the `games` row and its printing mark references) and per language a `cards-<key>-<lang>-<hash>.ndjson.gz` (one `cards` row per line, embeddings included), each with its size and SHA-256. It also names the card embedding and printing mark versions they were made with.
- `scripts/export-card-catalogs.ts` exports only catalogs whose cards changed since the published manifest (a fingerprint of count, `updated_at`, embedding and printing mark versions), so unchanged catalogs cost no database reads. File names carry their content hash, the manifest is uploaded last, and files the current or previous manifest names are kept.
- `scripts/import-card-catalogs.ts` (`dist/scripts/import-card-catalogs.js` in the server image) downloads, checks the SHA-256 and upserts. `--games=mtg,pokemon --languages=en` (or `all`) installs, `--update` refreshes what is installed (`card_catalog_imports` remembers each catalog's file), `--list` shows what is published, `--force` re-reads files already installed. Rows are only rewritten when they differ, cards a catalog dropped are removed (never more than 10% at once), and an existing game row is never changed. It refuses catalogs made with another `CARD_EMBEDDING_VERSION` or `PRINTING_MARK_VERSION`: update Mault, or wait for the next nightly publish. `CARD_CATALOG_SOURCE` (or `--source=`) points it at another base URL or a local folder.
- CLI installs run `dist/scripts/run-daily-jobs.js` in a `jobs` container: the catalog update, then the price sync, daily at `MAULT_DAILY_JOBS_HOUR` in the host's time zone (setup asks for the hour, 4 by default).

Games that aren't published can still be synced from Admin as before.

## Deployment

Five images, built from the repo root and published by CI (`.github/workflows/deploy.yml`) to `ghcr.io/maultxyz/mault-*`, tagged `vX.Y.Z`, `sha-*` and `:latest` (from `master`) or `:dev`:

| Dockerfile            | Image            | Notes                                            |
| --------------------- | ---------------- | ------------------------------------------------ |
| `Dockerfile.server`   | `mault-server`   | Hono API; also contains the `sync-prices` script |
| `Dockerfile.web`      | `mault-web`      | Vite SPA on nginx, proxies `/api` to the server  |
| `Dockerfile.api-docs` | `mault-api-docs` | Public API reference                             |
| `Dockerfile.bot`      | `mault-bot`      | Optional Discord bot                             |
| `Dockerfile.shortener` | `mault-shortener` | Optional link shortener                         |

The images are public, so the web image reads its `VITE_*` settings at container start (`docker/web-env.sh` writes `env.js`). The server reports the bundled firmware's version from `FIRMWARE_VERSION` in `firmware/main/main.ino`, which the server image copies.

The scanner downloads its ONNX weights from `huggingface.co` at runtime (pinned by revision and SHA-256). Allowlist it in DNS blockers such as Pi-hole.

### Docker Compose

This builds the images from a checkout. To run the published images, use the [setup command](#self-hosting-with-the-setup-command) instead.

```bash
docker compose up --build -d                 # postgres, server, web (:8080), api-docs (:8081)
docker compose --profile shortener up --build -d   # + link shortener (:8082)
docker compose --profile bot up --build -d   # + Discord bot (internal :3002)
```

- For production, set `WEB_URL` to your public origin and use real secrets.
- Neon is the recommended database (see [Neon](#neon)). With `AUTH_PROVIDER=neon`, `.env` must point at a migrated Neon project; the bundled `postgres` then sits unused.
- Prices need the cron job from [Prices](#prices) (setup command installs run it for you).
- Leaderboards: an owner or admin can link an organization to the hosted Mault leaderboards under Settings > Integrations with a stats sync key from mault.xyz. Only daily scan totals are sent, first every past day, then once a day. `STATS_SYNC_TARGET_URL` (default `https://mault.xyz/api`) changes where they go.
- Mana Pool uploads (flag `manapoolSync`): register an integrator app on Mana Pool with the redirect URI `<API URL>/public/manapool/callback` (for example `https://mault.example/api/public/manapool/callback`) and the scopes `inventory:read`, `inventory:write`, `orders:read` and `offline_access`, add your API host to the app's webhook domains so new sales arrive as picks, then set `MANAPOOL_CLIENT_ID` and `MANAPOOL_CLIENT_SECRET`. A link Mault doesn't use for 90 days lapses and the seller links Mana Pool again; the link section shows the date.
- Push notifications (flag `pushNotifications`): the API sends them to the mobile app through Expo's push service (`https://exp.host`), so the API needs outbound access to it. Set `EXPO_ACCESS_TOKEN` when the Expo project has enhanced push security turned on; without it pushes are sent unauthenticated. Mobile builds need `EAS_PROJECT_ID` (the project whose push credentials the app uses).

### Link shortener

Short links are optional. Without them, share links and shop catalogs are shared as their full tokenized URLs. To share `https://<short domain>/<code>` instead, run the standalone shortener (`packages/shortener`, image `mault-shortener`) on its own domain:

1. Route the short domain to the shortener on port 3003 and set its `SHORT_LINK_TARGET_ORIGIN` to the web origin. It keeps its table in the database's `shortener` schema, created on start.
2. On the API, set `SHORT_LINK_BASE_URL` (the short domain), `SHORTENER_URL` (how the API reaches the shortener internally) and `SHORTENER_API_SECRET` (also given to the shortener).

The API then registers each link's code with the shortener and re-registers every live link when it starts, so links created while short links were off also get short URLs. Unknown codes redirect to the web app's `/link-not-found`. Platform admins can also create custom links on the short domain (for example `/discord` to an invite) under Admin > Short links. Mobile builds need `MOBILE_SHORT_LINK_URL` set to the same domain to read those QR codes.

### Coolify

`docker-compose-coolify.yml` runs the published images (web, API, pgvector Postgres, optional bot and link shortener), so nothing builds on your server. `MAULT_IMAGE_TAG` picks the tag (default `latest`; set e.g. `v1.2.3` to pin).

1. **+ New** > **Public Repository** with `https://github.com/maultxyz/mault`, branch `master`, build pack **Docker Compose** and compose file `/docker-compose-coolify.yml`.
2. Set `WEB_URL` (public origin, no trailing slash) and give `POSTGRES_PASSWORD`, `IMPERSONATION_SECRET`, `OWN_AUTH_TOKEN_PEPPER`, and `MONITOR_LINK_SECRET` each its own `openssl rand -hex 32` value. Everything else is optional (see `.env.docker.example`).
3. Route your domain to the **web** service on port 80 (e.g. `https://mault.example.com:80`).
4. Deploy. The API migrates before starting. To update, redeploy: Coolify fetches the latest compose file and pulls the current images.
5. Under **Scheduled Tasks**, add the catalog update (`node packages/server/dist/scripts/import-card-catalogs.js --update`, frequency `30 3 * * *`) and the price sync (`node packages/server/dist/scripts/sync-prices.js`, frequency `0 4 * * *`), both in container `server`. Install games once from the `server` terminal with `node packages/server/dist/scripts/import-card-catalogs.js --games=mtg --languages=en` (`--list` shows what is published).

- **Neon (recommended):** also set `AUTH_PROVIDER` / `VITE_AUTH_PROVIDER` to `neon`, `MAULT_HOSTING=self`, `DATABASE_SSL=true` and the Neon values, and run the migrations from a checkout before each deploy. Neon handles backups, so the `mault-postgres` volume then holds nothing you need.
- **Short links:** route a short domain to the **shortener** service on port 3003 and set `SHORT_LINK_BASE_URL`, `SHORT_LINK_TARGET_ORIGIN` and `SHORTENER_API_SECRET` (see [Link shortener](#link-shortener)); without them the shortener idles.
- **Sorter size:** `SORTER_MAX_MODULES` (API, default and maximum 10) caps how many modules a sorter can be configured with. Past 5 modules a sorter needs a second PCA9685 at I2C address `0x41` and firmware 2.15.0+ (Pi controller pi-0.4.0); see `firmware/PROTOCOL.md`.
- **Discord:** set `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID` and `BOT_API_SECRET` and redeploy; without them the bot idles.
- **Data:** Postgres lives in the `mault-postgres` volume; keep it and back it up. The default `DATABASE_URL` uses `POSTGRES_PASSWORD` unencoded, so keep it URL-safe (hex is). Changing `POSTGRES_PASSWORD` later doesn't change the database's password, and changing `OWN_AUTH_TOKEN_PEPPER` signs everyone out.

### Monitoring (Better Stack)

Error tracking and uptime monitoring are optional and use [Better Stack](https://betterstack.com).

- **Errors:** set `BETTER_STACK_ERRORS_DSN` (API) and `VITE_BETTER_STACK_ERRORS_DSN` (web) to the Sentry-compatible DSN of a Better Stack Errors application. Only exceptions are sent.
- **Uptime:** create an Uptime API token, then run `pnpm uptime:sync` with the public URLs of the deployment (it refuses `localhost`). It creates or updates, by name, HTTP monitors for the web app, the API's `/api/public/version`, and the link shortener and API docs when `SHORT_LINK_BASE_URL` and `VITE_API_DOCS_URL` are set. It also creates heartbeats for services Better Stack can't reach from outside and prints each heartbeat URL:
  - **Discord bot:** set `BETTER_STACK_BOT_HEARTBEAT_URL` on the bot; it pings every minute while connected to Discord.
  - **Price sync and card catalog sync** (production only): set `BETTER_STACK_PRICE_SYNC_HEARTBEAT_URL` and `BETTER_STACK_CATALOG_SYNC_HEARTBEAT_URL` as secrets in the GitHub `production` environment. Scheduled runs ping on success and report `/fail` on failure.

```bash
BETTER_STACK_UPTIME_API_TOKEN=... WEB_URL=https://mault.example.com \
  SHORT_LINK_BASE_URL=https://mlt.example VITE_API_DOCS_URL=https://docs.mault.example.com \
  pnpm uptime:sync                       # add -- --environment=dev for a dev deployment
```

Rerun it whenever a URL changes. Values in your shell take precedence over `.env`. No monitor or heartbeat touches the database, so none of them keeps Neon awake: the API monitor checks only that the process answers, and database failures surface through error tracking when real requests hit them.

### Discord bot

The bot only talks to the server over HTTP (`SERVER_URL`), and the server calls back into the bot's small HTTP server (`BOT_URL`/`BOT_PORT`) to post scan notifications, alerts and rule matches into the channels chosen in Settings > Integrations. Both directions share `BOT_API_SECRET`. Commands are registered globally; set `DISCORD_DEV_GUILD_ID` for faster iteration in development. To give people who link their account with `/link-account` a role in your own server, pick the server and role under Admin > Discord channels (the bot needs Manage Roles and a role above it). Linking and unlinking add and remove the role right away. Someone who links before joining that server gets the role by running `/link-account` again once they're in it. To DM new members of your own server instructions for `/link-account`, set `DISCORD_WELCOME_GUILD_IDS` to its server ID (comma-separate several) and enable the Server Members intent under Bot > Privileged Gateway Intents in the Discord Developer Portal; without the intent the bot can't log in.

## Hardware

Full BOM, wiring and assembly steps are at `/build`. In short:

- **Controller**: Arduino Uno R4 Minima (USB), Uno R4 WiFi (USB + Bluetooth) or ESP32 / ESP32-S3 (USB, Bluetooth and Wi-Fi), driving a PCA9685 over I2C
- **Modules**: 3 positional SG90 servos each (trapdoor, paddle gate, pusher); add modules any time without reflashing, the count is set in Calibration
- **Feeder**: one continuous-rotation servo plus an IR sensor for feed detection
- **Enclosure**: `3d model/` (Fusion 360 / STEP source and printable `.3mf`)

### Firmware

The sketch is `firmware/main/` (`main.ino` plus the BLE, Wi-Fi and LED tabs). The easiest path is flashing from the app, which uses the builds published by `.github/workflows/firmware-release.yml`. To build it yourself, install ArduinoJson, Adafruit PWM Servo Driver, Adafruit NeoPixel and (Uno R4 WiFi) ArduinoBLE, and use the FQBNs from that workflow; ESP32-S3 builds need `USBMode=hwcdc,CDCOnBoot=cdc,FlashMode=dio,PartitionScheme=min_spiffs`.

The firmware has no idea what a bin is: the app resolves each bin to a module and direction (`left`, `right` or `bottom`) and sends newline-delimited JSON at 9600 baud, such as `{"seq":42,"route":{"module":2,"direction":"left"}}`. Note that `"left"` lands on the physical right. `firmware/PROTOCOL.md` documents every command and the USB, BLE and Wi-Fi transports. The PCA9685 channel layout (Standard from channel 0, or Legacy from channel 4 for older wiring) is chosen in Calibration and sent at connect time.

### Raspberry Pi

See [Raspberry Pi](#Raspberry-Pi-and-Orange-Pi-Zero-4). The sorter stays plugged into the Pi, and a USB webcam on the Pi is the scanner camera.

### Wi-Fi remote

ESP32 boards on firmware 2.10.0+ can be driven without a cable. Wi-Fi is configured over USB or Bluetooth, then the board holds a WebSocket to `/sorter-link/device` and the server relays it to one browser. The board dials `SORTER_LINK_URL`, else `API_URL`, else the web origin. In local development set it to a LAN address the board can reach, e.g. `ws://192.168.1.20:3001/sorter-link/device`. The relay is in process, so the board and its browser must reach the same server instance.

### Webcam

A Logitech C920 works well with: auto focus off, focus 50%, auto exposure on, low light compensation on, auto white balance on, brightness 140, contrast 140, saturation 160, sharpness 130.

## Licensing

| Component               | License         |
| ----------------------- | --------------- |
| Software source code    | GPL-3.0         |
| 3D models (`3d model/`) | CC BY-NC-SA 4.0 |

See the `LICENSE` file in each directory for the full terms.
