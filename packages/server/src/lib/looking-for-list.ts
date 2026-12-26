import {
  cardPriceFor,
  lookingForCardKey,
  toTradeOfferCardOption,
  withoutRepeatedLookingForCards,
  type LookingForCard,
  type LookingForCardRef,
  type LookingForCardsRequest,
  type LookingForListCard,
  type LookingForManagedCard,
  type OrgPricing,
  type PagedList,
  type PlayingCard,
  type PublicLookingForOverview,
} from "@magic-vault/shared";
import { db, type Transaction } from "../db";
import { resolveCardSearchForGame } from "./card-search/resolve";
import { searchCardsByIds } from "./card-search/stored-cards";
import {
  LOOKING_FOR_LIST_CACHE_MAX_ENTRIES,
  LOOKING_FOR_LIST_CACHE_TTL_MS,
  LOOKING_FOR_LIST_CACHE_VARIANT_KEY,
  LOOKING_FOR_OVERVIEW_CACHE_VARIANT_KEY,
} from "./constants/looking-for-list";
import { logActivity } from "./activity-log";
import { isFeatureEnabled } from "./feature-flags";
import type { AuditRecorder } from "./interfaces/audit";
import type { LookingForCardRow } from "./interfaces/looking-for-list";
import {
  countListedCardsByGame,
  countLookingForCards,
  readFirstLookingForRows,
  readListedRowsPage,
  readMostWantedRows,
} from "./looking-for-list-store";
import { createOrgReadCache } from "./org-read-cache";

const publicLookingForCardsCache = createOrgReadCache<LookingForCard[]>(
  "lookingForList.publicCards",
  LOOKING_FOR_LIST_CACHE_TTL_MS,
  LOOKING_FOR_LIST_CACHE_MAX_ENTRIES,
  0,
  { isUnaffectedByCardWrites: true, isUnaffectedByScanSaves: true },
);

const publicLookingForOverviewCache = createOrgReadCache<PublicLookingForOverview>(
  "lookingForList.publicOverview",
  LOOKING_FOR_LIST_CACHE_TTL_MS,
  LOOKING_FOR_LIST_CACHE_MAX_ENTRIES,
  0,
  { isUnaffectedByCardWrites: true, isUnaffectedByScanSaves: true },
);

const publicLookingForPagesCache = createOrgReadCache<PagedList<LookingForListCard>>(
  "lookingForList.publicPages",
  LOOKING_FOR_LIST_CACHE_TTL_MS,
  LOOKING_FOR_LIST_CACHE_MAX_ENTRIES,
  0,
  { isUnaffectedByCardWrites: true, isUnaffectedByScanSaves: true },
);

async function withCatalogCards<Ref extends LookingForCardRef, Item>(
  refs: Ref[],
  toItem: (ref: Ref, card: PlayingCard) => Item,
): Promise<Item[]> {
  const refsByCatalog = new Map<string, Ref[]>();
  for (const ref of refs) {
    const catalogKey = `${ref.gameKey}|${ref.lang}`;
    refsByCatalog.set(catalogKey, [...(refsByCatalog.get(catalogKey) ?? []), ref]);
  }
  const cardsByKey = new Map<string, PlayingCard>();
  for (const catalogRefs of refsByCatalog.values()) {
    const [{ gameKey, lang }] = catalogRefs;
    const resolved = resolveCardSearchForGame(gameKey, lang);
    if (!resolved) continue;
    const storedCards = await searchCardsByIds(
      resolved,
      catalogRefs.map((ref) => ref.cardId),
    );
    for (const ref of catalogRefs) {
      const storedCard = storedCards.get(ref.cardId);
      if (storedCard) cardsByKey.set(lookingForCardKey(ref), storedCard);
    }
  }
  return refs.flatMap((ref) => {
    const storedCard = cardsByKey.get(lookingForCardKey(ref));
    return storedCard ? [toItem(ref, storedCard)] : [];
  });
}

function toLookingForListCard(ref: LookingForCardRef, card: PlayingCard): LookingForListCard {
  return {
    ...toTradeOfferCardOption(card, ref.gameKey),
    lang: ref.lang,
    rarity: card.rarity,
    largeImageUrl: card.image?.normal || card.image?.small || null,
  };
}

export function hydrateLookingForCards(refs: LookingForCardRef[]): Promise<LookingForCard[]> {
  return withCatalogCards(withoutRepeatedLookingForCards(refs), (ref, card) => ({
    ...toTradeOfferCardOption(card, ref.gameKey),
    lang: ref.lang,
  }));
}

export function hydrateManagedLookingForCards(
  rows: LookingForCardRow[],
  pricing: OrgPricing,
): Promise<LookingForManagedCard[]> {
  return withCatalogCards(rows, (row, card) => ({
    ...toLookingForListCard(row, card),
    position: row.position,
    addedAt: row.createdAt.toISOString(),
    mostWantedRank: row.mostWantedRank,
    marketPrice: cardPriceFor(
      card,
      card.foilOnlyFoilType ? { isFoil: true, foilType: card.foilOnlyFoilType } : false,
      pricing.source,
    ),
  }));
}

export async function withCatalogMatches<Ref extends LookingForCardRef>(refs: Ref[]): Promise<Ref[]> {
  return withCatalogCards(withoutRepeatedLookingForCards(refs), (ref) => ref);
}

export async function logLookingForChange(
  tx: Transaction,
  audit: AuditRecorder,
  details: Record<string, unknown>,
): Promise<number> {
  const totalCount = await countLookingForCards(tx, audit.actor.orgId);
  await logActivity(audit, {
    action: "lookingForList.updated",
    summary: String(totalCount),
    details,
  });
  return totalCount;
}

export function loadPublicLookingForCards(orgId: string): Promise<LookingForCard[]> {
  if (!isFeatureEnabled("lookingForList", { orgId, isStaff: false })) return Promise.resolve([]);
  return publicLookingForCardsCache.get(orgId, LOOKING_FOR_LIST_CACHE_VARIANT_KEY, async () =>
    hydrateLookingForCards(await readFirstLookingForRows(db, orgId)),
  );
}

function showsFullLookingForList(orgId: string): boolean {
  const audience = { orgId, isStaff: false };
  return (
    isFeatureEnabled("lookingForList", audience) && isFeatureEnabled("lookingForPage", audience)
  );
}

export function loadPublicLookingForOverview(orgId: string): Promise<PublicLookingForOverview> {
  if (!showsFullLookingForList(orgId)) {
    return Promise.resolve({ usesFullList: false, mostWanted: [], games: [] });
  }
  return publicLookingForOverviewCache.get(
    orgId,
    LOOKING_FOR_OVERVIEW_CACHE_VARIANT_KEY,
    async () => ({
      usesFullList: true,
      mostWanted: await withCatalogCards(await readMostWantedRows(db, orgId), toLookingForListCard),
      games: await countListedCardsByGame(db, orgId),
    }),
  );
}

export function loadPublicLookingForPage(
  orgId: string,
  request: LookingForCardsRequest,
): Promise<PagedList<LookingForListCard>> {
  const { page, pageSize } = request;
  if (!showsFullLookingForList(orgId)) {
    return Promise.resolve({ items: [], total: 0, page, pageSize });
  }
  return publicLookingForPagesCache.get(orgId, JSON.stringify(request), async () => {
    const { rows, total } = await readListedRowsPage(db, orgId, request);
    return { items: await withCatalogCards(rows, toLookingForListCard), total, page, pageSize };
  });
}
