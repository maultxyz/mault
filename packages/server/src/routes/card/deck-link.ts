import {
  deckLinkImportRequestSchema,
  parseDeckLinkUrl,
  type DeckLinkImportResult,
} from "@magic-vault/shared";
import { Hono } from "hono";
import {
  DECK_LINK_IMPORT_RATE_LIMIT_MAX_ENTRIES,
  DECK_LINK_IMPORT_RATE_LIMIT_REQUESTS,
  DECK_LINK_IMPORT_RATE_LIMIT_WINDOW_MS,
} from "../../lib/constants/deck-links";
import { fetchDeckLinkImport } from "../../lib/deck-links";
import { createRateLimiter } from "../../lib/public-api/rate-limit";
import {
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

const consumeDeckLinkImportRateLimit = createRateLimiter({
  requests: DECK_LINK_IMPORT_RATE_LIMIT_REQUESTS,
  windowMs: DECK_LINK_IMPORT_RATE_LIMIT_WINDOW_MS,
  maxEntries: DECK_LINK_IMPORT_RATE_LIMIT_MAX_ENTRIES,
});

export const deckLinkImportRoute = new Hono<AppEnv>().post(
  "/deck-link",
  requireAuth,
  requireOrg,
  markRequestAsReadOnly,
  async (c) => {
    const parsed = deckLinkImportRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    const reference = parsed.success ? parseDeckLinkUrl(parsed.data.url) : null;
    if (!reference) {
      return c.json<DeckLinkImportResult>(
        { success: false, message: "Unsupported deck link." },
        400,
      );
    }
    if (!consumeDeckLinkImportRateLimit(c.get("orgId")).allowed) {
      return c.json<DeckLinkImportResult>({
        success: false,
        message: "Too many deck links loaded. Wait a few minutes and try again.",
        failure: "unavailable",
      });
    }
    const result = await fetchDeckLinkImport(reference);
    if (!result.deck) {
      return c.json<DeckLinkImportResult>({
        success: false,
        message: "Couldn't load that deck.",
        failure: result.failure,
      });
    }
    return c.json<DeckLinkImportResult>({
      success: true,
      message: "Deck loaded.",
      data: result.deck,
    });
  },
);
