import { SORT_TEST_MAX_SAMPLE_SIZE, type PlayingCard } from "@magic-vault/shared";
import { Hono } from "hono";
import {
  RANDOM_SAMPLE_CANDIDATE_MULTIPLIER,
  RANDOM_SAMPLE_RATE_LIMIT_MAX_ENTRIES,
  RANDOM_SAMPLE_RATE_LIMIT_REQUESTS,
  RANDOM_SAMPLE_RATE_LIMIT_WINDOW_MS,
  RANDOM_SAMPLE_RATE_LIMITED_MESSAGE,
} from "../../lib/constants/card-search";
import { cardMatchSegments } from "../../lib/card-match-index";
import { sampleCardIdsFromSegment } from "../../lib/card-search/random-sample";
import { resolveCardSearchForGame } from "../../lib/card-search/resolve";
import { searchCardsByIds } from "../../lib/card-search/stored-cards";
import { createRateLimiter } from "../../lib/public-api/rate-limit";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";

const consumeRandomSampleRateLimit = createRateLimiter({
  requests: RANDOM_SAMPLE_RATE_LIMIT_REQUESTS,
  windowMs: RANDOM_SAMPLE_RATE_LIMIT_WINDOW_MS,
  maxEntries: RANDOM_SAMPLE_RATE_LIMIT_MAX_ENTRIES,
});

export const randomSampleCardsRoute = new Hono<AppEnv>().get(
  "/random-sample",
  requireAuth,
  requireOrg,
  async (c) => {
    const gameKey = c.req.query("gameKey") ?? "";
    const lang = c.req.query("lang") || "en";
    const resolved = resolveCardSearchForGame(gameKey, lang);
    if (!resolved) {
      return c.json({ success: false, message: "Unknown game." }, 400);
    }
    const requested = Number.parseInt(c.req.query("count") ?? "", 10);
    if (!Number.isInteger(requested) || requested < 1) {
      return c.json({ success: false, message: "Invalid count." }, 400);
    }
    if (!consumeRandomSampleRateLimit(c.get("orgId")).allowed) {
      return c.json({ success: false, message: RANDOM_SAMPLE_RATE_LIMITED_MESSAGE }, 429);
    }
    const count = Math.min(requested, SORT_TEST_MAX_SAMPLE_SIZE);
    const [segment] = await cardMatchSegments({
      gameKey,
      lang,
      matchAllLanguages: false,
    });
    const candidateIds = segment
      ? sampleCardIdsFromSegment(segment, count * RANDOM_SAMPLE_CANDIDATE_MULTIPLIER)
      : [];
    const sampledCards: PlayingCard[] = [];
    for (
      let chunkStart = 0;
      chunkStart < candidateIds.length && sampledCards.length < count;
      chunkStart += count
    ) {
      const chunkIds = candidateIds.slice(chunkStart, chunkStart + count);
      const cardsById = await searchCardsByIds(resolved, chunkIds);
      for (const cardId of chunkIds) {
        const card = cardsById.get(cardId);
        if (card && sampledCards.length < count) sampledCards.push(card);
      }
    }
    return c.json({
      success: true,
      message: "Loaded random cards.",
      data: sampledCards,
    });
  },
);
