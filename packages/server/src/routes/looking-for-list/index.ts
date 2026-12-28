import {
  canManageOrgSettings,
  LOOKING_FOR_IMPORT_SHOWN_CARDS_MAX,
  lookingForCardAdditionsSchema,
  lookingForCardsSchema,
  lookingForCsvImportSchema,
  lookingForListSaveSchema,
  lookingForMostWantedSchema,
  toLookingForCardRef,
  withoutLookingForCards,
  type FeatureFlagKey,
  type LookingForCard,
  type LookingForChangeResult,
  type LookingForCsvImportResult,
  type LookingForListSaveErrorCode,
  type LookingForListSaveResult,
  type LookingForListSettings,
  type LookingForManagedCard,
  type LookingForMatches,
  type LookingForOverview,
  type PagedList,
  type Result,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { authQuery, type Transaction } from "../../db";
import { auditedQuery } from "../../lib/audit/audited-query";
import {
  LOOKING_FOR_LIST_FORBIDDEN_MESSAGE,
  LOOKING_FOR_LIST_INVALID_MESSAGE,
  LOOKING_FOR_LIST_UNAVAILABLE_MESSAGE,
} from "../../lib/constants/looking-for-list";
import { isFeatureEnabled } from "../../lib/feature-flags";
import type { LookingForCsvMatches } from "../../lib/interfaces/looking-for-list";
import {
  hydrateLookingForCards,
  hydrateManagedLookingForCards,
  logLookingForChange,
  withCatalogMatches,
} from "../../lib/looking-for-list";
import { resolveLookingForCsvImport } from "../../lib/looking-for-csv-import";
import {
  addLookingForCards,
  countListedCardsByGame,
  findLookingForRows,
  lockLookingForList,
  readFirstLookingForRows,
  readListedRowsPage,
  readMostWantedRows,
  removeLookingForCards,
  replaceFirstLookingForCards,
  replaceMostWantedCards,
  restoreLookingForCards,
} from "../../lib/looking-for-list-store";
import { readLookingForCardsRequest } from "../../lib/looking-for-list-request";
import { loadOrgPricing } from "../../lib/price-source";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

function saveFailure(
  c: Context<AppEnv>,
  errorCode: LookingForListSaveErrorCode,
  message: string,
) {
  const result: LookingForListSaveResult = { success: false, message, errorCode };
  return c.json(result);
}

async function areFlagsOn(
  c: Context<AppEnv>,
  flags: readonly FeatureFlagKey[],
): Promise<boolean> {
  const audience = {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  };
  return flags.every((flag) => isFeatureEnabled(flag, audience));
}

const isLookingForListEnabled = (c: Context<AppEnv>) => areFlagsOn(c, ["lookingForList"]);
const isLookingForPageEnabled = (c: Context<AppEnv>) =>
  areFlagsOn(c, ["lookingForList", "lookingForPage"]);

const canEditList = (c: Context<AppEnv>) => canManageOrgSettings(c.get("orgRole"));

async function changeRefusal(
  c: Context<AppEnv>,
  isEnabled: (c: Context<AppEnv>) => Promise<boolean>,
) {
  if (!(await isEnabled(c))) {
    return saveFailure(c, "unavailable", LOOKING_FOR_LIST_UNAVAILABLE_MESSAGE);
  }
  if (!canEditList(c)) return saveFailure(c, "forbidden", LOOKING_FOR_LIST_FORBIDDEN_MESSAGE);
  return null;
}

async function changeList(
  c: Context<AppEnv>,
  details: Record<string, unknown>,
  change: (tx: Transaction) => Promise<void>,
) {
  const totalCount = await auditedQuery(c, async (tx, audit) => {
    await lockLookingForList(tx, c.get("orgId"));
    await change(tx);
    return logLookingForChange(tx, audit, details);
  });
  const result: LookingForChangeResult = {
    success: true,
    message: "Saved.",
    data: { totalCount },
  };
  return c.json(result);
}

async function readCsvImport(c: Context<AppEnv>) {
  const refusal = await changeRefusal(c, isLookingForPageEnabled);
  if (refusal) return refusal;
  const input = lookingForCsvImportSchema.safeParse(await c.req.json().catch(() => null));
  if (!input.success) return saveFailure(c, "invalid", LOOKING_FOR_LIST_INVALID_MESSAGE);
  const { gameKey, lang } = input.data;
  const matches = await resolveLookingForCsvImport(input.data);
  if (!matches) return saveFailure(c, "invalid", LOOKING_FOR_LIST_INVALID_MESSAGE);
  return { gameKey, lang, matches };
}

function csvImportResult(
  { refs, unmatchedRowCount, unmatchedRows }: LookingForCsvMatches,
  alreadyListedCount: number,
  newCards: LookingForCard[] = [],
): Result<LookingForCsvImportResult> {
  return {
    success: true,
    message: "Loaded.",
    data: {
      newCardCount: refs.length - alreadyListedCount,
      alreadyListedCount,
      unmatchedRowCount,
      unmatchedRows,
      newCards,
    },
  };
}

export const lookingForListRouter = new Hono<AppEnv>()
  .get("/", requireAuth, requireOrg, async (c) => {
    const isEnabled = await isLookingForListEnabled(c);
    const rows = isEnabled
      ? await authQuery(c.get("jwtClaims"), (tx) => readFirstLookingForRows(tx, c.get("orgId")))
      : [];
    const data: LookingForListSettings = {
      cards: await hydrateLookingForCards(rows),
      canEdit: isEnabled && canEditList(c),
    };
    const result: Result<LookingForListSettings> = { success: true, message: "Loaded.", data };
    return c.json(result);
  })
  .put("/", requireAuth, requireOrg, async (c) => {
    const refusal = await changeRefusal(c, isLookingForListEnabled);
    if (refusal) return refusal;
    const input = lookingForListSaveSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return saveFailure(c, "invalid", LOOKING_FOR_LIST_INVALID_MESSAGE);
    const orgId = c.get("orgId");
    const refs = (await hydrateLookingForCards(input.data.cards)).map(toLookingForCardRef);
    const rows = await auditedQuery(c, async (tx, audit) => {
      await lockLookingForList(tx, orgId);
      await replaceFirstLookingForCards(tx, orgId, refs);
      await logLookingForChange(tx, audit, { cards: refs });
      return readFirstLookingForRows(tx, orgId);
    });
    const result: LookingForListSaveResult = {
      success: true,
      message: "Saved.",
      data: { cards: await hydrateLookingForCards(rows), canEdit: true },
    };
    return c.json(result);
  })
  .get("/overview", requireAuth, requireOrg, async (c) => {
    if (!(await isLookingForPageEnabled(c))) {
      return saveFailure(c, "unavailable", LOOKING_FOR_LIST_UNAVAILABLE_MESSAGE);
    }
    const orgId = c.get("orgId");
    const { rows, games, pricing } = await authQuery(c.get("jwtClaims"), async (tx) => ({
      rows: await readMostWantedRows(tx, orgId),
      games: await countListedCardsByGame(tx, orgId),
      pricing: await loadOrgPricing(tx, orgId),
    }));
    const data: LookingForOverview = {
      canEdit: canEditList(c),
      mostWanted: await hydrateManagedLookingForCards(rows, pricing),
      games,
    };
    const result: Result<LookingForOverview> = { success: true, message: "Loaded.", data };
    return c.json(result);
  })
  .get("/cards", requireAuth, requireOrg, async (c) => {
    if (!(await isLookingForPageEnabled(c))) {
      return saveFailure(c, "unavailable", LOOKING_FOR_LIST_UNAVAILABLE_MESSAGE);
    }
    const orgId = c.get("orgId");
    const request = readLookingForCardsRequest(c);
    const { rows, total, pricing } = await authQuery(c.get("jwtClaims"), async (tx) => ({
      ...(await readListedRowsPage(tx, orgId, request)),
      pricing: await loadOrgPricing(tx, orgId),
    }));
    const data: PagedList<LookingForManagedCard> = {
      items: await hydrateManagedLookingForCards(rows, pricing),
      total,
      page: request.page,
      pageSize: request.pageSize,
    };
    const result: Result<PagedList<LookingForManagedCard>> = {
      success: true,
      message: "Loaded.",
      data,
    };
    return c.json(result);
  })
  .post("/matches", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    if (!(await isLookingForListEnabled(c))) {
      return saveFailure(c, "unavailable", LOOKING_FOR_LIST_UNAVAILABLE_MESSAGE);
    }
    const input = lookingForCardsSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return saveFailure(c, "invalid", LOOKING_FOR_LIST_INVALID_MESSAGE);
    const orgId = c.get("orgId");
    const { rows, pricing } = await authQuery(c.get("jwtClaims"), async (tx) => ({
      rows: await findLookingForRows(tx, orgId, input.data.cards),
      pricing: await loadOrgPricing(tx, orgId),
    }));
    const data: LookingForMatches = {
      canEdit: canEditList(c),
      cards: await hydrateManagedLookingForCards(rows, pricing),
    };
    const result: Result<LookingForMatches> = { success: true, message: "Loaded.", data };
    return c.json(result);
  })
  .post("/cards", requireAuth, requireOrg, async (c) => {
    const refusal = await changeRefusal(c, isLookingForListEnabled);
    if (refusal) return refusal;
    const input = lookingForCardAdditionsSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return saveFailure(c, "invalid", LOOKING_FOR_LIST_INVALID_MESSAGE);
    const cards = await withCatalogMatches(input.data.cards);
    if (cards.length === 0) return saveFailure(c, "invalid", LOOKING_FOR_LIST_INVALID_MESSAGE);
    return changeList(c, { added: cards.map(toLookingForCardRef) }, (tx) =>
      restoreLookingForCards(tx, c.get("orgId"), cards),
    );
  })
  .post("/csv-import/preview", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const csvImport = await readCsvImport(c);
    if (csvImport instanceof Response) return csvImport;
    const { matches } = csvImport;
    const listedRows = await authQuery(c.get("jwtClaims"), (tx) =>
      findLookingForRows(tx, c.get("orgId"), matches.refs),
    );
    const newRefs = withoutLookingForCards(matches.refs, listedRows);
    const newCards = await hydrateLookingForCards(
      newRefs.slice(0, LOOKING_FOR_IMPORT_SHOWN_CARDS_MAX),
    );
    return c.json(csvImportResult(matches, listedRows.length, newCards));
  })
  .post("/csv-import", requireAuth, requireOrg, async (c) => {
    const csvImport = await readCsvImport(c);
    if (csvImport instanceof Response) return csvImport;
    const { gameKey, lang, matches } = csvImport;
    const orgId = c.get("orgId");
    const alreadyListedCount = await auditedQuery(c, async (tx, audit) => {
      await lockLookingForList(tx, orgId);
      const listedRows = await findLookingForRows(tx, orgId, matches.refs);
      const newCardCount = matches.refs.length - listedRows.length;
      if (newCardCount > 0) {
        await addLookingForCards(tx, orgId, matches.refs);
        await logLookingForChange(tx, audit, { csvImport: { gameKey, lang, newCardCount } });
      }
      return listedRows.length;
    });
    return c.json(csvImportResult(matches, alreadyListedCount));
  })
  .post("/cards/removals", requireAuth, requireOrg, async (c) => {
    const refusal = await changeRefusal(c, isLookingForListEnabled);
    if (refusal) return refusal;
    const input = lookingForCardsSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return saveFailure(c, "invalid", LOOKING_FOR_LIST_INVALID_MESSAGE);
    return changeList(c, { removed: input.data.cards }, (tx) =>
      removeLookingForCards(tx, c.get("orgId"), input.data.cards),
    );
  })
  .put("/most-wanted", requireAuth, requireOrg, async (c) => {
    const refusal = await changeRefusal(c, isLookingForListEnabled);
    if (refusal) return refusal;
    const input = lookingForMostWantedSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return saveFailure(c, "invalid", LOOKING_FOR_LIST_INVALID_MESSAGE);
    const refs = await withCatalogMatches(input.data.cards);
    return changeList(c, { mostWanted: refs }, (tx) =>
      replaceMostWantedCards(tx, c.get("orgId"), refs),
    );
  });
