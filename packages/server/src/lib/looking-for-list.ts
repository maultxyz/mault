import {
  LOOKING_FOR_CARDS_MAX,
  lookingForCardKey,
  lookingForListSaveSchema,
  toLookingForCardRef,
  toTradeOfferCardOption,
  withoutRepeatedLookingForCards,
  type LookingForCard,
  type LookingForCardRef,
  type PlayingCard,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { orgSettings } from "../db/schema";
import { resolveCardSearchForGame } from "./card-search/resolve";
import { searchCardsByIds } from "./card-search/stored-cards";
import {
  LOOKING_FOR_LIST_CACHE_MAX_ENTRIES,
  LOOKING_FOR_LIST_CACHE_TTL_MS,
  LOOKING_FOR_LIST_CACHE_VARIANT_KEY,
} from "./constants/looking-for-list";
import { logActivity } from "./activity-log";
import { isFeatureEnabled } from "./feature-flags";
import type { AuditRecorder } from "./interfaces/audit";
import { createOrgReadCache } from "./org-read-cache";

const publicLookingForCardsCache = createOrgReadCache<LookingForCard[]>(
  "lookingForList.publicCards",
  LOOKING_FOR_LIST_CACHE_TTL_MS,
  LOOKING_FOR_LIST_CACHE_MAX_ENTRIES,
  0,
  { isUnaffectedByCardWrites: true, isUnaffectedByScanSaves: true },
);

function storedLookingForCardRefs(stored: unknown): LookingForCardRef[] {
  const parsed = lookingForListSaveSchema.safeParse({
    cards: Array.isArray(stored) ? stored.slice(0, LOOKING_FOR_CARDS_MAX) : [],
  });
  return parsed.success ? parsed.data.cards : [];
}

export async function readLookingForCardRefs(
  runner: Transaction | typeof db,
  orgId: string,
): Promise<LookingForCardRef[]> {
  const [row] = await runner
    .select({ lookingForCards: orgSettings.lookingForCards })
    .from(orgSettings)
    .where(eq(orgSettings.orgId, orgId))
    .limit(1);
  return storedLookingForCardRefs(row?.lookingForCards);
}

export async function hydrateLookingForCards(refs: LookingForCardRef[]): Promise<LookingForCard[]> {
  const uniqueRefs = withoutRepeatedLookingForCards(refs);
  const refsByCatalog = new Map<string, LookingForCardRef[]>();
  for (const ref of uniqueRefs) {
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
  return uniqueRefs.flatMap((ref) => {
    const storedCard = cardsByKey.get(lookingForCardKey(ref));
    return storedCard ? [{ ...toTradeOfferCardOption(storedCard, ref.gameKey), lang: ref.lang }] : [];
  });
}

export async function saveLookingForCards(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  cards: LookingForCard[],
): Promise<void> {
  const nextRefs = cards.map(toLookingForCardRef);
  await tx
    .insert(orgSettings)
    .values({ orgId, lookingForCards: nextRefs })
    .onConflictDoUpdate({
      target: [orgSettings.orgId],
      set: { lookingForCards: nextRefs, updatedAt: new Date() },
    });
  await logActivity(audit, {
    action: "lookingForList.updated",
    summary: String(nextRefs.length),
    details: { cards: nextRefs },
  });
}

export function loadPublicLookingForCards(orgId: string): Promise<LookingForCard[]> {
  if (!isFeatureEnabled("lookingForList", { orgId, isStaff: false })) return Promise.resolve([]);
  return publicLookingForCardsCache.get(orgId, LOOKING_FOR_LIST_CACHE_VARIANT_KEY, async () =>
    hydrateLookingForCards(await readLookingForCardRefs(db, orgId)),
  );
}
