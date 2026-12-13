import {
  decodePrintingMarkGrids,
  parsePrintedLanguageCodeFormValue,
  PLAY_POKEMON_STAMP_FORM_FIELD,
  PRINTED_LANGUAGE_CODE_FORM_FIELD,
  type CardSearchEmbeddings,
} from "@magic-vault/shared";import { Hono } from "hono";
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
  parseEmbeddingField,
  parsePreferredSetCodes,
} from "./shared";
import { databaseErrorResponse } from "../../lib/database-error-response";
import { CardMatchIndexLoadingError } from "../../lib/card-match-index";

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
          embedding,
          includesEmbedding: false,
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
      embedding,
      includesEmbedding: false,
      audience,
    });
    if (cardBack) return c.json(cardBack);
    const preferredSetCodes = parsePreferredSetCodes(body);
    const printingMarksGameKey =
      typeof body["printingMarksGameKey"] === "string"
        ? body["printingMarksGameKey"]
        : null;
    const printedLanguageCode = parsePrintedLanguageCodeFormValue(
      body[PRINTED_LANGUAGE_CODE_FORM_FIELD],
    );
    const playPokemonStamp = parsePrintedLanguageCodeFormValue(
      body[PLAY_POKEMON_STAMP_FORM_FIELD],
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
            printingMarkGrids:
              matchScope.gameKey === printingMarksGameKey
                ? decodePrintingMarkGrids(
                    body["printingMarks"],
                    matchScope.gameKey,
                  )
                : null,
            printedLanguageCode:
              matchScope.gameKey === printingMarksGameKey
                ? printedLanguageCode
                : null,
            playPokemonStamp:
              matchScope.gameKey === printingMarksGameKey
                ? playPokemonStamp
                : null,
          }),
      );
      const attached = await attachMatchedCards(
        result,
        scope.gameKey,
        scope.lang,
      );
      return c.json(
        scopes.length > 1 ? tagWithGame(attached, scope.gameKey) : attached,
      );
    } catch (err) {
      if (err instanceof CardMatchIndexLoadingError) throw err;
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
