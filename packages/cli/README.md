# @maultxyz/mault

Run your own [Mault](https://mault.xyz) server, the open-source trading card scanner and sorter, with Docker.

```bash
npx @maultxyz/mault setup
```

You need Docker with Compose v2 (Docker Desktop on Windows and macOS) and Node.js 20 or newer. Setup asks:

- where to keep accounts and cards: Postgres on this machine, or [Neon](https://neon.com)
- how people open Mault: your home network, your own domain with HTTPS set up for you, or behind a reverse proxy you already run
- with Postgres on this machine, whether to send password reset and invite emails through [Resend](https://resend.com) (your API key and a sender address on a domain you verified there); otherwise invites are shared as links
- whether to also show Mault's public website (home page, features, build and setup guides); off by default, so visitors go straight to sign-in
- which card games and languages to install (ready to scan, nothing is synced or vectorized on your machine)
- whether to update card data and prices every day, and at what hour
- which data to keep: scan photos, scan diagnostics, change history, price history, scan statistics and restorable deletes (the same switches as Admin > App settings > Data and storage; turning some off saves database space, for example on Neon's free tier)
- which features to switch on: all of them by default, or pick each one from a list (the same switches as Admin > Feature flags); `update` switches on features that are new in the version it installs
- whether to connect a Discord bot

It writes `.env` (with new secrets), `docker-compose.yml`, `docker-compose.override.yml` and `mault.json` into the folder you pick, starts Mault and installs your card catalogs. Open the address it prints and create your account; the first one becomes the admin. Rerun `setup` to change your answers: secrets, accounts and cards are kept.

Run the other commands in that folder, or pass `--dir <folder>`:

| Command | What it does |
| ------- | ------------ |
| `npx @maultxyz/mault catalogs` | Add card games or languages |
| `npx @maultxyz/mault catalogs update` | Download newer card catalogs now (the daily job does this too) |
| `npx @maultxyz/mault catalogs list` | Show published catalogs and what is installed |
| `npx @maultxyz/mault update` | Install the newest Mault (`--tag v1.2.3` pins a version) |
| `npx @maultxyz/mault status` | Show what is running |
| `npx @maultxyz/mault logs [service]` | Follow the logs |
| `npx @maultxyz/mault start` / `stop` | Start or stop Mault |
| `npx @maultxyz/mault backup [file]` | Save a database backup (built-in Postgres) |
| `npx @maultxyz/mault uninstall` | Delete Mault: its containers, downloaded images, the built-in database, Caddy certificates and the files setup wrote (asks you to type "delete" first) |

The full guide, including Coolify and Raspberry Pi setups, is at [mault.xyz/self-host](https://mault.xyz/self-host). Source: [github.com/maultxyz/mault](https://github.com/maultxyz/mault/tree/master/packages/cli). GPL-3.0.
