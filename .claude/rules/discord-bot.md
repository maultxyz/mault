---
paths:
  - "packages/bot/**"
  - "packages/**/*discord*"
  - "packages/**/*discord*/**"
  - "packages/**/bot/**"
  - "packages/**/bot-*"
---

# Discord bot

- Each guild maps to one org; every channel and rule target is validated against the linked guild, and mentions are limited to the requested roles.
- Scan notification images are rendered by the server (`lib/discord/scan-notification-image.ts`), not the bot.
- `discord_user_links` is server-only (plain `db`, filtered by the verified `userId`).
- Customer status DMs send only when `BOT_URL`/`BOT_API_SECRET` are set; each change is claimed once in SQL, only for changes after the switch was turned on.
- Welcome DMs go only to `DISCORD_WELCOME_GUILD_IDS`; the privileged `GuildMembers` intent is requested only when that list is set.
