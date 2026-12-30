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
import { vectorizeCardImage } from "../../lib/vectorize";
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
  parsePreferredSetCodes,
} from "./shared";
import {
  playPokemonStampFromImageBuffer,
  printedLanguageCodeFromImageBuffer,
} from "../../lib/printing-marks/scan";
import { databaseErrorResponse } from "../../lib/database-error-response";
import { CardMatchUnavailableError } from "../../lib/card-match-unavailable";
import { toPortraitCardImage } from "../../lib/card-image";

export const searchByImageRoute = new Hono<AppEnv>().post(
  "/",
  requireAuth,
  requireOrg,
  markRequestAsReadOnly,
  async (c) => {
    const body = await c.req.parseBody();
    const file = body["image"];
    const collectionGuid =
      typeof body["collectionGuid"] === "string"
        ? body["collectionGuid"]
        : undefined;

    if (!file || typeof file === "string") {
      return c.json({ success: false, message: "No image provided." }, 400);
    }

    if (!file.type.startsWith("image/")) {
      return c.json(
        { success: false, message: "Uploaded file is not an image." },
        400,
      );
    }

    let buffer: Buffer;
    let embeddings: Awaited<ReturnType<typeof vectorizeCardImage>>;
    try {
      buffer = await toPortraitCardImage(Buffer.from(await file.arrayBuffer()));
      embeddings = await vectorizeCardImage(buffer);
    } catch (err) {
      console.error(err);
      return c.json(
        { success: false, message: "Failed to vectorize image." },
        500,
      );
    }

    const audience = {
      orgId: c.get("orgId"),
      isStaff: await isPlatformStaff(c.get("userId")),
    };

    if (await resolveCollectionSortsByGame(c.get("jwtClaims"), collectionGuid)) {
      const gameKeys = parseMatchGameKeys(body["matchGameKeys"]);
      return c.json(
        (await findCardBack({
          gameKeys,
          lang: null,
          embedding: embeddings.embedding,
          includesEmbedding: true,
          audience,
        })) ?? (await findGameOnlyMatch(gameKeys, embeddings)),
      );
    }
    const resolved = await resolveScanMatchScope(c.get("jwtClaims"), collectionGuid, body);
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
    const cardBack = await findCardBack({
      gameKeys: scopes.map((scope) => scope.gameKey),
      lang: resolved.lang,
      embedding: embeddings.embedding,
      includesEmbedding: true,
      audience,
    });
    if (cardBack) return c.json(cardBack);
    const preferredSetCodes = parsePreferredSetCodes(body);

    const printedLanguageCode = await printedLanguageCodeFromImageBuffer(
      resolved.gameKey,
      buffer,
    );
    const playPokemonStamp = await playPokemonStampFromImageBuffer(
      resolved.gameKey,
      buffer,
    );

    try {
      const { result, scope } = await findBestMatchAcrossGames(
        scopes,
        (matchScope) =>
          findCardMatches({
            ...matchScope,
            embeddings,
            preferredSetCodes,
            skipsUnloadedIndex: matchScope.gameKey !== resolved.gameKey,
            refusesWhenSearchIsBusy: true,
            printedLanguageCode:
              matchScope.gameKey === resolved.gameKey
                ? printedLanguageCode
                : null,
            playPokemonStamp:
              matchScope.gameKey === resolved.gameKey ? playPokemonStamp : null,
          }),
      );
      const withEmbedding = result.diagnostics
        ? {
            ...result,
            diagnostics: {
              ...result.diagnostics,
              embedding: embeddings.embedding,
            },
          }
        : result;
      const attached = await attachMatchedCards(
        withEmbedding,
        scope.gameKey,
        scope.lang,
      );
      return c.json(
        scopes.length > 1 ? tagWithGame(attached, scope.gameKey) : attached,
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
