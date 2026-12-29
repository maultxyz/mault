import type { CardSearchEmbeddings } from "@magic-vault/shared";
import { Hono } from "hono";
import {
  findBestMatchAcrossGames,
  matchScopesForGames,
  parseMatchGameKeys,
  tagWithGame,
} from "../../lib/card-search/match-games";
import {
  resolveCollectionSortsByGame,
} from "../../lib/card-search/resolve";
import { resolveScanMatchScope } from "../../lib/card-search/scan-match-scope";
import { findGameOnlyMatch } from "./game-only-match";
import { sendDiscordNotification } from "../../lib/discord";
import { findCardBack } from "../../lib/card-backs";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import {
  attachMatchedCards,
  findCardMatches,
  parseClientPrintingMarks,
  parseEmbeddingField,
  parsePreferredSetCodes,
} from "./shared";
import { databaseErrorResponse } from "../../lib/database-error-response";
import { CardMatchUnavailableError } from "../../lib/card-match-unavailable";
import { createServerTiming, withServerTiming } from "../../lib/server-timing";

export const searchByVectorRoute = new Hono<AppEnv>().post(
  "/by-vector",
  requireAuth,
  requireOrg,
  markRequestAsReadOnly,
  async (c) => {
    const body = await c.req.parseBody();
    const collectionGuid =
      typeof body["collectionGuid"] === "string"
        ? body["collectionGuid"]
        : undefined;

    const embedding = parseEmbeddingField(body["embedding"]);
    if (!embedding) {
      return c.json({ success: false, message: "No embedding provided." }, 400);
    }
    const embeddings: CardSearchEmbeddings = { embedding };
    const timing = createServerTiming();
    const [isStaff, sortsByGame] = await timing.measure("access", () =>
      Promise.all([
        isPlatformStaff(c.get("userId")),
        resolveCollectionSortsByGame(c.get("jwtClaims"), collectionGuid),
      ]),
    );
    const audience = { orgId: c.get("orgId"), isStaff };

    if (sortsByGame) {
      const gameKeys = parseMatchGameKeys(body["matchGameKeys"]);
      const result = await timing.measure("match", async () =>
        (await findCardBack({
          gameKeys,
          lang: null,
          embedding,
          includesEmbedding: false,
          audience,
        })) ?? (await findGameOnlyMatch(gameKeys, embeddings)),
      );
      return withServerTiming(c, timing, "by-vector", () => c.json(result));
    }
    const resolved = await timing.measure("scope", () =>
      resolveScanMatchScope(c.get("jwtClaims"), collectionGuid, body),
    );
    if (!resolved) {
      return c.json(
        { success: false, message: "No game configured for this collection." },
        400,
      );
    }
    const scopes = matchScopesForGames(
      resolved,
      parseMatchGameKeys(body["matchGameKeys"]),
    );
    const cardBack = await timing.measure("cardBack", () =>
      findCardBack({
        gameKeys: scopes.map((scope) => scope.gameKey),
        lang: resolved.lang,
        embedding,
        includesEmbedding: false,
        audience,
      }),
    );
    if (cardBack) return withServerTiming(c, timing, "by-vector", () => c.json(cardBack));
    const preferredSetCodes = parsePreferredSetCodes(body);

    try {
      const { result, scope } = await timing.measure("match", () =>
        findBestMatchAcrossGames(scopes, (matchScope) =>
          findCardMatches({
            ...matchScope,
            embeddings,
            preferredSetCodes,
            skipsUnloadedIndex: matchScope.gameKey !== resolved.gameKey,
            refusesWhenSearchIsBusy: true,
            timing: scopes.length === 1 ? timing : undefined,
            ...parseClientPrintingMarks(body, matchScope.gameKey),
          }),
        ),
      );
      const attached = await timing.measure("cards", () =>
        attachMatchedCards(result, scope.gameKey, scope.lang),
      );
      return withServerTiming(c, timing, "by-vector", () =>
        c.json(
          scopes.length > 1 ? tagWithGame(attached, scope.gameKey) : attached,
        ),
      );
    } catch (err) {
      if (err instanceof CardMatchUnavailableError) throw err;
      const orgId = c.req.header("X-Org-Id");
      if (orgId) {
        void sendDiscordNotification(
          orgId,
          {
            title: "Mault: Card Search Error",
            description:
              "A database error occurred while searching for a card.",
            color: 0xed4245,
            timestamp: new Date().toISOString(),
          },
          "error",
        );
      }
      return databaseErrorResponse(c, err);
    }
  },
);
