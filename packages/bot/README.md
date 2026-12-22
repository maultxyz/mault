# @magic-vault/bot

The optional Mault Discord bot (discord.js). `/link` connects a Discord server to an organization, `/stats` shows collection stats and `/link-account` links a Discord user to their Mault account. Scan notifications, alerts and rule matches go to the channels chosen in Settings > Integrations.

## Run it

```bash
pnpm dev:bot                              # from the repo root (pnpm dev leaves the bot out)
docker compose --profile bot up --build -d
```

The published image is `ghcr.io/maultxyz/mault-bot`.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID` | The bot's Discord application; without them the bot idles |
| `SERVER_URL` | How the bot reaches the API |
| `BOT_URL`, `BOT_PORT` | How the API reaches the bot's small HTTP server to post messages |
| `BOT_API_SECRET` | Shared by the API and the bot, both directions |
| `DISCORD_DEV_GUILD_ID` | Registers commands in one server for faster iteration in development (otherwise global) |
| `DISCORD_WELCOME_GUILD_IDS` | Servers whose new members get a DM explaining `/link-account` (needs the Server Members intent) |
| `BETTER_STACK_BOT_HEARTBEAT_URL` | Optional heartbeat, pinged every minute while connected |

To give people who link their account a role in your own server, pick the server and role under Admin > Discord channels (the bot needs Manage Roles and a role above it). For welcome DMs, enable the Server Members intent under Bot > Privileged Gateway Intents in the Discord Developer Portal; without it the bot can't log in while `DISCORD_WELCOME_GUILD_IDS` is set.
