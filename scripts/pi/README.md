# Raspberry Pi and Orange Pi Zero 4

A Raspberry Pi or Orange Pi Zero 4 runs the sorter headlessly, either linked to a Mault account at mault.xyz or hosting the local-auth app itself. This folder holds its installer, services, camera and Bluetooth helpers, the GPIO controller (`controller/`) and the SD image build (`image/`).

Releases: [`pi-latest`](https://github.com/maultxyz/mault/releases/tag/pi-latest) ([SD image](https://github.com/maultxyz/mault/releases/download/pi-latest/mault-pi.img.xz)), [`pi-dev`](https://github.com/maultxyz/mault/releases/tag/pi-dev), built by [Pi Release](../../.github/workflows/pi-release.yml).

## What you need

- **Board:** a Raspberry Pi 4 or 5 with a 16 GB or larger microSD card and Raspberry Pi Imager, or another arm64 board on a 64-bit Debian-based OS (such as an Orange Pi Zero 4) for the installer command.
- **Camera:** a USB webcam plugged into the board. It is the scanner camera.
- **Sorter:** either a PCA9685 servo driver and sensors wired to the board's GPIO/I2C header (no firmware needed), or an Arduino/ESP32 with Mault [firmware](../../firmware/README.md) over USB or Bluetooth (Bluetooth needs a BLE adapter).
- **Network:** Ethernet or Wi-Fi with internet access (card data, updates, linking, and `huggingface.co` for the model). Open `http://mault.local` from a device on the same network.
- **Linked boards:** a Mault account where you are an owner or admin of the organization the sorter scans into.
- **Optional:** SSH, for the [`mault` commands](#commands-on-the-board). Getting running needs only a browser.

## Getting running

1. **Install:** flash `mault-pi.img.xz` and fill in `mault-config.txt` (Raspberry Pi 4/5), or run the [installer command](#other-arm64-boards-or-an-existing-raspberry-pi-os-install) on another board.
2. **Linked board:** open `http://mault.local`, sign in to Mault and enter the link code it shows (also `sudo mault link`). Pick the Pi in the scanner's sorter menu, calibrate and scan.
3. **Self-hosted board:** open `http://mault.local` and sign up (the first account is platform admin), sync a game in Admin, run `sudo mault prices` once, then calibrate and scan.
4. **Keep it current:** use **Update** in the app or `sudo mault update`. OS security updates install themselves.

## Commands on the board

Run these over SSH (`ssh <username>@mault.local`, with the username from `mault-config.txt`). `sudo mault help` prints the list.

| Command | What it does |
| --- | --- |
| `sudo mault status` | Installed version and the state of each Mault service |
| `sudo mault urls` | Addresses to open Mault from on this network |
| `sudo mault version` | Installed version only |
| `sudo mault link [--wait]` | Link code, or link status once linked; `--wait` waits up to 30 s for a code |
| `sudo mault logs [api\|camera\|controller\|update\|setup]` | Recent log output, `api` by default (last 200 lines) |
| `sudo mault start` / `stop` / `restart` | Control the Mault services. They start at boot on their own |
| `sudo mault update [--bundle FILE]` | Install the latest release, or a downloaded bundle. Refused during scans; rolls back if the new version doesn't answer |
| `sudo mault os-updates` | Turn on automatic OS security updates (already on for new installs) |
| `sudo mault sorter usb` | Use an Arduino/ESP32 over USB or Bluetooth (`PI_SORTER=0`) |
| `sudo mault sorter builtin [raspberry-pi\|orange-pi-zero4]` | Drive the sorter over GPIO/I2C (`PI_SORTER=1`) |
| `sudo mault hosting mault.xyz\|self` | Link to a Mault account, or keep cards and accounts on the board. Scanned cards don't move |
| `sudo mault prices` | Pull prices now (self-hosted; also runs daily at 04:00) |
| `sudo reboot` | Restart the board when the app asks after an OS update; wait until no scan is running |
| `sudo -u postgres pg_dump mault > mault-backup.sql` | Back up a self-hosted board's database; keep `/var/lib/mault/.env` with it |

The API log is at `/var/lib/mault/.local/state/mault/api.log` (`sudo mault logs`).

## Installing

Nothing is cloned or built on the board: it runs a prebuilt release. Pi Release runs nightly on master and can be dispatched by hand: from master it publishes `pi-v<app version>` (bundle and installer) and points `pi-latest`'s `manifest.json` and `install.sh` at it. The SD image is rebuilt only by the Sunday run (or a manual run with the image input on); the release `pi-latest` points at gets it. From dev it publishes `<version>-dev.<run>` to the `pi-dev` pre-release. The bundle holds its own Node, the built API with its runtime dependencies, the Pi-mode web build and the Pi helpers.

### Raspberry Pi 4 or 5

Download `mault-pi.img.xz` from the `pi-latest` release and flash it with Raspberry Pi Imager (Imager offers no OS customisation for custom images). Before the first boot, open the card's `bootfs` drive on any computer and fill in `mault-config.txt`:

- `hosting=self` keeps cards and accounts on the board; the default `hosting=mault.xyz` links it to a Mault account.
- A username and password (an administrator account), `ssh=yes` for SSH, and Wi-Fi details. Ethernet needs none of it.

`mault-boot-config.service` applies it on every boot, erases the passwords from the file and writes the result on its `Status` line, so the same file also resets a forgotten password. On first boot, `mault-setup.service` writes secrets, creates the database (self-hosted only) and starts Mault. A linked board installs the newest release right after it links.

**Quick setup (flag `piQuickSetup`):** Settings > Raspberry Pis > **Set up a Raspberry Pi** makes a one-time setup code (valid 7 days) and a ready `mault-config.txt` with the Wi-Fi details and `setup_code=`. The Wi-Fi password never reaches the server. The board redeems the code when it starts, and falls back to showing a link code when the code is refused.

**Setup hotspot:** a board with Wi-Fi hardware and no network 90 s after boot opens an open `Mault-Setup-XXXX` network (`setup-hotspot.py`). Join it from a phone, pick the Wi-Fi and an optional setup code, and the board joins that network (it comes back to the hotspot with the error if it can't). While idle the hotspot retries saved Wi-Fi every 5 minutes.

### Other arm64 boards, or an existing Raspberry Pi OS install

```bash
curl -fsSL https://github.com/maultxyz/mault/releases/download/pi-latest/install.sh | sudo bash
```

`install.sh` installs Postgres with pgvector, nginx, ffmpeg, the webcam tools, BlueZ and Bleak, creates the `mault-service` account, unpacks the release into root-owned `/opt/mault/releases/<version>` (`/opt/mault/current` points at the running one), installs the `mault` command and the root helpers, and runs `setup.sh`. Setup writes `/var/lib/mault/.env` with new secrets, creates the database and enables the services so they start at boot. Reruns keep the saved settings. `sudo bash install.sh --bundle mault-pi-arm64.tar.gz` installs a downloaded bundle offline.

A board that still has a `~/mault` checkout from the old git-based installer is migrated when the installer runs with `sudo` from that user. Delete the old checkout once Mault is running.

Orange Pi Zero 4 direct mode needs a supported Zero 4 system image and the libgpiod v2 Python API (`python3-libgpiod`, installed by setup). Enable the image's `i2c0` boot overlay and reboot so the header TWI0 adapter is available.

To build a bundle yourself, run `scripts/pi/build-bundle.sh --version <x.y.z> --manifest-url <url> --out <dir>` on linux-arm64 with the Dockerfiles' Node and pnpm.

## Choices

**Sorter:** `PI_SORTER=1` (the board drives the sorter through GPIO/I2C) or `PI_SORTER=0` (an Arduino/ESP32 over USB or Bluetooth). The SD image picks `PI_SORTER=1` when a PCA9685 answers on I2C bus 1, else `PI_SORTER=0`. The installer asks, or reads `PI_SORTER` and `PI_SORTER_BOARD` from the environment. Change it later with `sudo mault sorter`.

**Hosting:** `MAULT_HOSTING=hosted` (recommended) links the board to your Mault account at mault.xyz, and `MAULT_HOSTING=self` keeps a database and accounts on the board. A hosted board runs a slim API (`dist/pi-link.js`) with no local database and shows an 8-character link code: enter it in Mault as an owner or admin, or open `http://mault.local` for a page with the code and a button that fills it in. The code is readable only from the board's own network and only while unlinked. Existing installs stay self-hosted. Switch with `sudo mault hosting`.

## How it runs

| Service | Role |
| --- | --- |
| `nginx` (system) | Serves the web app on ports 80 and 8080 and proxies `/api` to the API |
| `mault-api` | API on `127.0.0.1:3001`; runs migrations on start |
| `mault-camera` | `camera-ctl.py` on `127.0.0.1:8765`. This process owns the USB webcam |
| `mault-controller` | Direct mode only: the Python GPIO/I2C controller, started and stopped with the API |
| `mault-prices` | Daily price sync at 04:00 (timer, self-hosted only) |

The `mault-*` units are systemd user services of `mault-service`, rendered by `install-services.mjs`. The API binds only to localhost; requests reach it through nginx. The bundled web app runs in Pi mode: `/` goes straight to sign-in and the marketing pages are left out.

The scan loop runs in the API, so scanning continues with every browser closed: feed, wait the settle delay, take the photo, match and route. One headless session runs per organization; stop it before switching its sorter or camera. If a bin fills, scanning pauses with the current card kept; empty the bins in the app and resume.

**Direct mode** (`PI_SORTER=1`): the Pi itself is the sorter, through a single built-in station. Calibration is stored in `/var/lib/mault/.pi-controller/calibration.json`. Several browsers share the controller connection; during a scan, competing motion commands answer busy.

**External sorters** (`PI_SORTER=0`): connect USB sorters from the sorter menu, each as its own station with its own calibration, collection and camera. Bluetooth (BlueZ and Bleak, installed by the installer) is offered when the board has a BLE adapter; the API owns the connection, so it works from any browser and in headless scans. A missing selected device is an error, never a fallback to another one.

`PI_HOST=1` (or a Raspberry Pi device-tree model with `PI_HOST` unset) turns on the remote-browser behaviour; `PI_HOST=0` turns it off. `WEBCAM_DEVICE` selects a specific `/dev/video*` node.

## Updates

Admins can update from the app's banner (**Update Mault**), which asks the root updater (`mault-update.path`, `run-update.sh`) to run. The app can only request an update, never choose what gets installed: the updater downloads the bundle the manifest names, checks its SHA-256, unpacks it next to the running release, switches `/opt/mault/current` and restarts the services, switching back if the new version doesn't answer. Boards install whatever version the manifest names, so dispatching Pi Release with `rollback_tag: pi-vX.Y.Z` moves every board back. Updates are refused during scans, motion, sorter connections and database syncs.

The operating system patches itself with `unattended-upgrades` (Debian security fixes and the Raspberry Pi archive), never rebooting on its own. When a restart is needed, admins see a banner asking them to run `sudo reboot` when no scan is running.

## Security

The API faces the network as `mault-service`, so nothing root runs is within that account's reach:

| Path | Holds |
| --- | --- |
| `/opt/mault` | Releases and the `current` link, root-owned and read-only to the service |
| `/usr/local/sbin/mault` | The `mault` command (a root-owned copy, not a link into a release) |
| `/usr/local/lib/mault` | Root helpers that never run from a release |
| `/var/lib/mault-system` | Root state; `requests/` is the app's update drop box |
| `/var/lib/mault` | The service account's own data (`.env`, calibration, logs); root never reads or writes it directly |

Before root runs anything from a release, `trusted-tree.py` checks that every directory leading to it and every file under `scripts/pi` is root-owned and not writable by anyone else. Root scripts pin `PATH` and run Python with `-I`.

If installation stops with `/opt is writable by group or others`, run `sudo chmod go-w -- /opt` and rerun the installer.

**Boards on Pi release 1.0.209 or older** can't switch themselves over: run the installer command once over SSH instead of `sudo mault update`. It replaces the old releases without running them; settings, accounts, cards and calibration stay.

## Tests

```bash
python3 -m unittest scripts.pi.controller.test_controller scripts.pi.controller.test_detection_hardware
python3 -m unittest discover -s scripts/pi/tests -p 'test_*.py'
```
