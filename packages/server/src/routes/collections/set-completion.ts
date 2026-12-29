import {
  SET_CARD_OWNERSHIPS,
  SET_CARD_SORTS,
  SET_COMPLETION_ALL_COLLECTIONS,
  SET_COMPLETION_GOALS,
  SET_COMPLETION_PAGE_SIZE,
  SET_COMPLETION_SET_CODE_MAX_LENGTH,
  SET_COMPLETION_SORTS,
  SET_COMPLETION_STATUSES,
  copiesPerCardFor,
  type SetCompletionCardQuery,
  type SetCompletionGoal,
  type SetCompletionListQuery,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { authReadQuery, type Transaction } from "../../db";
import {
  listSetCompletions,
  loadCatalogSetCards,
  loadOwnedSetCardPlaces,
  loadOwnedCountsBySet,
  loadSetPreviewImages,
  setCardsPage,
  setCompletionPage,
} from "../../lib/set-completion";
import {
  loadMatchingSetCardIds,
  loadSetCardMarketPrices,
  loadSetCopies,
  setCardFacets,
  splitSetCardFilters,
} from "../../lib/set-card-filters";
import { parsePageParams } from "../../lib/paging";
import type { SetCompletionScope } from "../../lib/interfaces/set-completion";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { isSetCompletionEnabledFor } from "./cards-copy-counts";
import { findCardsCollection, parseCardsQuery } from "./cards-query";

async function findSetCompletionScope(
  tx: Transaction,
  guid: string,
  orgId: string,
  requestedScope: string | undefined,
): Promise<SetCompletionScope | null> {
  const collection = await findCardsCollection(tx, guid, orgId);
  if (!collection?.gameKey) return null;
  return {
    collectionId: collection.id,
    includesAllCollections: requestedScope === SET_COMPLETION_ALL_COLLECTIONS,
    orgId,
    gameKey: collection.gameKey,
    lang: collection.lang,
    pricing: collection.pricing,
    fieldDefinitions: collection.fieldDefinitions,
  };
}

function parseGoal(c: Context<AppEnv>): SetCompletionGoal {
  const goal = c.req.query("goal");
  return SET_COMPLETION_GOALS.find((choice) => choice === goal) ?? SET_COMPLETION_GOALS[0];
}

function parseSetCompletionListQuery(c: Context<AppEnv>): SetCompletionListQuery {
  const status = c.req.query("status");
  const sort = c.req.query("sort");
  return {
    search: c.req.query("search") ?? "",
    status: SET_COMPLETION_STATUSES.find((choice) => choice === status) ?? SET_COMPLETION_STATUSES[0],
    sort: SET_COMPLETION_SORTS.find((choice) => choice === sort) ?? SET_COMPLETION_SORTS[0],
    goal: parseGoal(c),
  };
}

function parseSetCardsQuery(c: Context<AppEnv>): SetCompletionCardQuery {
  const ownership = c.req.query("ownership");
  const sort = c.req.query("sort");
  return {
    search: c.req.query("search") ?? "",
    ownership: SET_CARD_OWNERSHIPS.find((choice) => choice === ownership) ?? SET_CARD_OWNERSHIPS[0],
    sort: SET_CARD_SORTS.find((choice) => choice === sort) ?? SET_CARD_SORTS[0],
    goal: parseGoal(c),
  };
}

export const setCompletionRoute = new Hono<AppEnv>()
  .get("/:guid/set-completion", requireAuth, requireOrg, async (c) => {
    if (!(await isSetCompletionEnabledFor(c)))
      return c.json({ success: false, message: "Not found." }, 404);
    const owned = await authReadQuery(c.get("jwtClaims"), async (tx) => {
      const scope = await findSetCompletionScope(tx, c.req.param("guid"), c.get("orgId"), c.req.query("scope"));
      if (!scope) return null;
      const copiesPerCard = copiesPerCardFor(parseGoal(c), scope.gameKey);
      return { scope, copiesPerCard, countBySet: await loadOwnedCountsBySet(tx, scope, copiesPerCard) };
    });
    if (!owned) return c.json({ success: false, message: "Collection not found." });
    const { gameKey, lang } = owned.scope;
    return c.json({
      success: true,
      data: await setCompletionPage(
        await listSetCompletions(gameKey, lang, owned.countBySet, owned.copiesPerCard),
        parseSetCompletionListQuery(c),
        { ...parsePageParams(c), pageSize: SET_COMPLETION_PAGE_SIZE },
        gameKey,
        (setCodes) => loadSetPreviewImages(gameKey, lang, setCodes),
      ),
    });
  })
  .get("/:guid/set-completion/cards", requireAuth, requireOrg, async (c) => {
    if (!(await isSetCompletionEnabledFor(c)))
      return c.json({ success: false, message: "Not found." }, 404);
    const setCode = c.req.query("set")?.trim() ?? "";
    if (!setCode || setCode.length > SET_COMPLETION_SET_CODE_MAX_LENGTH)
      return c.json({ success: false, message: "A set is required." }, 400);
    const filters = splitSetCardFilters(parseCardsQuery(c.req.query()).filters);
    const owned = await authReadQuery(c.get("jwtClaims"), async (tx) => {
      const scope = await findSetCompletionScope(tx, c.req.param("guid"), c.get("orgId"), c.req.query("scope"));
      return (
        scope && {
          scope,
          placesByKey: await loadOwnedSetCardPlaces(tx, scope, setCode),
          copies: await loadSetCopies(tx, scope, setCode, filters),
        }
      );
    });
    if (!owned) return c.json({ success: false, message: "Collection not found." });
    const catalogSet = await loadCatalogSetCards(owned.scope.gameKey, owned.scope.lang, setCode);
    if (!catalogSet) return c.json({ success: false, message: "Set not found." });
    const { scope, placesByKey, copies } = owned;
    const [marketPriceByCardId, matchingCardIds] = await Promise.all([
      loadSetCardMarketPrices(scope, catalogSet),
      loadMatchingSetCardIds(scope, catalogSet, filters, placesByKey, copies.matchingKeys),
    ]);
    return c.json({
      success: true,
      data: setCardsPage(
        catalogSet,
        placesByKey,
        setCardFacets(catalogSet, copies.facets),
        marketPriceByCardId,
        parseSetCardsQuery(c),
        parsePageParams(c),
        scope.gameKey,
        matchingCardIds,
      ),
    });
  });
