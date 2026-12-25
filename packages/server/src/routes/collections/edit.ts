import {
  COLLECTION_HAS_CARDS_IN_PUBLIC_LOCATIONS_ERROR_CODE,
  collectionMatchLanguages,
  normalizeMatchLanguages,
} from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { COLLECTION_HAS_CARDS_IN_PUBLIC_LOCATIONS_MESSAGE } from "../../lib/constants/private-inventory";
import { authQuery } from "../../db";
import { cardImageVectors, collections, games } from "../../db/schema";
import { warmCardMatchSegments } from "../../lib/card-match-index";
import { clearCollectionMatchScopeCache } from "../../lib/card-search/resolve";
import { isValidCollectionName } from "../../lib/collection-limit";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { orgHasFeature } from "../../lib/plan-config";
import { emitToOrg } from "../../lib/session-stream";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { collectionNameTaken, loadCollections } from "./shared";

export const editCollectionRoute = new Hono<AppEnv>().put(
  "/:guid",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const { name, lang, matchAllLanguages, matchLanguages, isPrivate } = await c.req.json<{
      name: string;
      lang?: string;
      matchAllLanguages?: boolean;
      matchLanguages?: string[];
      isPrivate?: boolean;
    }>();
    if (!isValidCollectionName(name)) {
      return c.json({ success: false, message: "Invalid collection name." }, 400);
    }
    const isStaff = await isPlatformStaff(c.get("userId"));
    const acceptsMatchLanguages =
      Array.isArray(matchLanguages) &&
      isFeatureEnabled("collectionMatchLanguages", { orgId, isStaff });
    const acceptsIsPrivate =
      typeof isPrivate === "boolean" &&
      isFeatureEnabled("privateInventory", { orgId, isStaff });
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const [target] = await tx
        .select({
          id: collections.id,
          lang: collections.lang,
          matchAllLanguages: collections.matchAllLanguages,
          matchLanguages: collections.matchLanguages,
          isPrivate: collections.isPrivate,
          gameKey: games.key,
        })
        .from(collections)
        .leftJoin(games, eq(games.id, collections.gameId))
        .where(
          and(
            eq(collections.guid, guid),
            eq(collections.orgId, orgId),
            eq(collections.isDeleted, false),
          ),
        )
        .limit(1);
      if (!target) return { success: false, message: "Collection not found." };
      if (await collectionNameTaken(tx, orgId, name, guid)) {
        return {
          success: false,
          message: `A collection named "${name.trim()}" already exists.`,
          nameTaken: true,
        };
      }
      const nextLang = lang || target.lang;
      if (nextLang !== target.lang) {
        if (!target.gameKey) {
          return { success: false, message: "Collection has no game." };
        }
        const [syncedCard] = await tx
          .select({ id: cardImageVectors.id })
          .from(cardImageVectors)
          .where(
            and(
              eq(cardImageVectors.gameKey, target.gameKey),
              eq(cardImageVectors.lang, nextLang),
            ),
          )
          .limit(1);
        if (!syncedCard) {
          return {
            success: false,
            message: `No cards are synced in language: ${nextLang}`,
          };
        }
      }
      const nextMatchAllLanguages =
        matchAllLanguages ?? target.matchAllLanguages;
      const nextMatchLanguages = acceptsMatchLanguages
        ? normalizeMatchLanguages(matchLanguages)
        : target.matchLanguages;
      const nextIsPrivate =
        acceptsIsPrivate && (await orgHasFeature(tx, orgId, "businessTools"))
          ? isPrivate === true
          : target.isPrivate;
      if (nextIsPrivate && !target.isPrivate) {
        const cardsInPublicLocations = await tx.execute(sql`
          SELECT 1
          FROM collection_cards cc
          JOIN storage_locations sl
            ON sl.id = cc.location_id AND NOT sl.is_private AND sl.is_deleted = false
          WHERE cc.collection_id = ${target.id}
          LIMIT 1
        `);
        if (cardsInPublicLocations.rows.length > 0) {
          return {
            success: false,
            message: COLLECTION_HAS_CARDS_IN_PUBLIC_LOCATIONS_MESSAGE,
            errorCode: COLLECTION_HAS_CARDS_IN_PUBLIC_LOCATIONS_ERROR_CODE,
          };
        }
      }
      await tx
        .update(collections)
        .set({
          name,
          lang: nextLang,
          matchAllLanguages: nextMatchAllLanguages,
          matchLanguages: nextMatchLanguages,
          isPrivate: nextIsPrivate,
          updatedAt: new Date(),
        })
        .where(eq(collections.id, target.id));
      const matchScopeChanged =
        nextLang !== target.lang ||
        nextMatchAllLanguages !== target.matchAllLanguages ||
        nextMatchLanguages.join() !== target.matchLanguages.join();
      return {
        ...(await loadCollections(tx, orgId)),
        changedMatchScope:
          matchScopeChanged && target.gameKey
            ? {
                gameKey: target.gameKey,
                lang: nextLang,
                matchAllLanguages: nextMatchAllLanguages,
                matchLanguages: nextMatchLanguages,
              }
            : null,
      };
    });
    if ("changedMatchScope" in result) {
      const { changedMatchScope, ...response } = result;
      if (changedMatchScope) {
        clearCollectionMatchScopeCache();
        warmCardMatchSegments(
          (collectionMatchLanguages(changedMatchScope) ?? [changedMatchScope.lang]).map(
            (language) => ({
              gameKey: changedMatchScope.gameKey,
              lang: language,
              matchAllLanguages: false,
            }),
          ),
        );
      }
      if (response.success) emitToOrg(orgId, "collections_changed", { guid });
      return c.json(response);
    }
    return c.json(
      result,
      "nameTaken" in result && result.nameTaken ? 409 : 200,
    );
  },
);
