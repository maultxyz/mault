import { CARD_SEARCH_ALL_LANGUAGES } from "./constants/card-language.constant";
import { SCAN_PILE_FILING_CONCURRENCY } from "./constants/scan-pile.constant";
import { collectionMatchLanguages } from "./card-language";
import { defaultCatalogLangOf } from "./global-search";
import type { Collection } from "./interfaces/collections.interface";
import type {
  FileScanPileGroupsOptions,
  FileScanPileOptions,
  ScanPileCard,
  ScanPileFilingOutcome,
  ScanPileFilingResult,
  ScanPileFilingTarget,
  ScanPileGroupsSummary,
  ScanPileLanguageGroup,
  ScanPileScope,
} from "./interfaces/scan-pile.interface";
import type { PlayingCard, PlayingCardWithDistance } from "./interfaces/card.interface";
import { scanPanelAlternatives } from "./scan-session-summary";
import type { ScannedCard } from "./interfaces/scanner.interface";
import type { MatchedScanPlanInput } from "./interfaces/scan-plan.interface";
import { prepareMatchedScanPlan } from "./scan-plan";
import type { ScanPileCsvExportRequest } from "./schemas/card-export.schema";

export function scanPileCardLang(card: PlayingCardWithDistance, scope: ScanPileScope): string {
  if (card.lang) return card.lang;
  return scope.lang === CARD_SEARCH_ALL_LANGUAGES ? defaultCatalogLangOf(scope.gameKey) : scope.lang;
}

export function scanPileCardOf(record: ScannedCard, scope: ScanPileScope): ScanPileCard {
  return {
    ...scanPileSaveRecord({ ...record, gameKey: scope.gameKey, lang: "" }),
    gameKey: scope.gameKey,
    lang: scanPileCardLang(record.card, scope),
  };
}

export function scanPileGroupKey(gameKey: string, lang: string): string {
  return `${gameKey}:${lang}`;
}

export function prepareScanPileCard(input: MatchedScanPlanInput, scope: ScanPileScope): ScanPileCard {
  const plan = prepareMatchedScanPlan(
    { ...input, gameKey: scope.gameKey },
    {
      binSet: null,
      configs: [],
      fieldDefinitions: [],
      binContents: [],
      countCardsInBin: () => 0,
      isBinFull: () => false,
      binRoom: () => 0,
      createRuleId: () => input.scanId,
    },
  );
  return scanPileCardOf(plan.record, scope);
}

export function scanPileAlternativeKey(card: Pick<PlayingCard, "id" | "lang">): string {
  return `${card.id}:${card.lang ?? ""}`;
}

export function swappedScanPileCard(card: ScanPileCard, alternativeKey: string): Partial<ScanPileCard> | null {
  const alternative = card.alternativeMatches?.find(
    (candidate) => scanPileAlternativeKey(candidate) === alternativeKey,
  );
  if (!alternative) return null;
  return correctedScanPileCard(card, alternative);
}

export function scanPileCardWithFinish(foilType: string | null): Partial<ScanPileCard> {
  return { foilType: foilType ?? undefined, isFoil: foilType != null || undefined };
}

export function sessionFoilTypeForGame(foilType: string | null, gameFoilTypes: readonly string[]): string | null {
  return foilType != null && gameFoilTypes.includes(foilType) ? foilType : null;
}

export function scanPileLanguageForGame(
  gameKey: string,
  languagesByGameKey: Readonly<Record<string, string>> | undefined,
): string {
  return languagesByGameKey?.[gameKey] ?? defaultCatalogLangOf(gameKey);
}

export function correctedScanPileCard(
  card: ScanPileCard,
  chosen: PlayingCard,
  gameKey: string = card.gameKey,
): Partial<ScanPileCard> {
  if (gameKey !== card.gameKey) {
    return {
      card: { ...chosen, distance: 0, confidence: 1 },
      gameKey,
      lang: chosen.lang ?? defaultCatalogLangOf(gameKey),
      lowConfidenceMatch: undefined,
      alternativeMatches: undefined,
      isFoil: chosen.foilOnlyFoilType ? true : undefined,
      foilType: chosen.foilOnlyFoilType ?? undefined,
      stamp: undefined,
    };
  }
  return {
    card: { ...chosen, distance: 0, confidence: 1 },
    lang: chosen.lang ?? card.lang,
    lowConfidenceMatch: undefined,
    alternativeMatches: scanPanelAlternatives(chosen, [card.card, ...(card.alternativeMatches ?? [])]),
  };
}

export function scanPileLanguageGroups(cards: readonly ScanPileCard[]): ScanPileLanguageGroup[] {
  const groupsByKey = new Map<string, ScanPileLanguageGroup>();
  for (const card of cards) {
    const key = scanPileGroupKey(card.gameKey, card.lang);
    const group = groupsByKey.get(key);
    if (group) group.cards.push(card);
    else groupsByKey.set(key, { gameKey: card.gameKey, lang: card.lang, cards: [card] });
  }
  return [...groupsByKey.values()].sort(
    (first, second) =>
      second.cards.length - first.cards.length ||
      first.gameKey.localeCompare(second.gameKey) ||
      first.lang.localeCompare(second.lang),
  );
}

export function summarizeScanPileGroups(
  groups: readonly Pick<ScanPileLanguageGroup, "gameKey" | "lang">[],
): ScanPileGroupsSummary {
  const gameCount = new Set(groups.map((group) => group.gameKey)).size;
  const languageCount = new Set(groups.map((group) => group.lang)).size;
  const mix =
    gameCount > 1
      ? languageCount > 1
        ? "severalGamesAndLanguages"
        : "severalGames"
      : languageCount > 1
        ? "severalLanguages"
        : null;
  return { mix, gameCount, languageCount };
}

export function readyScanPileCardCount(groups: readonly ScanPileFilingTarget[]): number {
  return groups.reduce((sum, group) => sum + (group.collectionGuid ? group.cards.length : 0), 0);
}

export function scanPileGameKeys(cards: readonly ScanPileCard[]): string[] {
  return [...new Set(cards.map((card) => card.gameKey))];
}

export function scanPileCollectionsFor(
  collections: readonly Collection[],
  gameKey: string,
  lang: string,
): Collection[] {
  return collections.filter(
    (collection) =>
      !collection.sortsByGame &&
      collection.game?.key === gameKey &&
      (collectionMatchLanguages(collection)?.includes(lang) ?? true),
  );
}

export function scanPileGroupsForCollection(
  cards: readonly ScanPileCard[],
  collection: Collection,
): ScanPileFilingTarget[] {
  return scanPileLanguageGroups(cards).map((group) => ({
    ...group,
    collectionGuid:
      scanPileCollectionsFor([collection], group.gameKey, group.lang).length > 0 ? collection.guid : null,
  }));
}

export function defaultScanPileCollectionGuid(
  collections: readonly Collection[],
  gameKey: string,
  lang: string,
  rememberedCollectionGuid: string | null,
): string | null {
  const candidates = scanPileCollectionsFor(collections, gameKey, lang);
  const remembered = candidates.find((collection) => collection.guid === rememberedCollectionGuid);
  const sameLanguage = candidates.find((collection) => !collection.matchAllLanguages);
  return (remembered ?? sameLanguage ?? candidates[0])?.guid ?? null;
}

export function scanPileSaveRecord(card: ScanPileCard): ScannedCard {
  return {
    scanId: card.scanId,
    card: card.card,
    scannedAt: card.scannedAt,
    capturedImageUrl: card.capturedImageUrl,
    capturedBackImageUrl: card.capturedBackImageUrl,
    alternativeMatches: card.alternativeMatches,
    isFoil: card.isFoil,
    foilType: card.foilType,
    stamp: card.stamp,
    condition: card.condition,
    lowConfidenceMatch: card.lowConfidenceMatch,
    vectorizedOn: card.vectorizedOn,
    diagnostics: card.diagnostics,
  };
}

export function scanPileExportCards(cards: readonly ScanPileCard[]): ScanPileCsvExportRequest["cards"] {
  return cards.map((card) => ({
    gameKey: card.gameKey,
    lang: card.lang,
    cardId: card.card.id,
    isFoil: card.isFoil ?? undefined,
    foilType: card.foilType ?? undefined,
    stamp: card.stamp ?? undefined,
    condition: card.condition ?? undefined,
    scannedAt: card.scannedAt,
  }));
}

export function scanPileFilingOutcomeOf(result: {
  success: boolean;
  scanLimitReached?: boolean;
  storageLocationUnavailable?: boolean;
}): ScanPileFilingOutcome {
  if (result.success) return { kind: "filed" };
  if (result.scanLimitReached) return { kind: "stopped", reason: "scanLimit" };
  if (result.storageLocationUnavailable) return { kind: "stopped", reason: "storageUnavailable" };
  return { kind: "stopped", reason: "locked" };
}

export async function fileScanPile({
  cards,
  fileCard,
  onCardFiled,
}: FileScanPileOptions): Promise<ScanPileFilingResult> {
  const filedScanIds: string[] = [];
  let stopReason: ScanPileFilingResult["stopReason"] = null;
  let nextIndex = 0;
  const fileNextCards = async () => {
    while (stopReason == null && nextIndex < cards.length) {
      const card = cards[nextIndex++];
      let outcome: ScanPileFilingOutcome;
      try {
        outcome = await fileCard(card);
      } catch {
        outcome = { kind: "stopped", reason: "failed" };
      }
      if (outcome.kind === "stopped") {
        stopReason ??= outcome.reason;
        return;
      }
      filedScanIds.push(card.scanId);
      onCardFiled(card);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(SCAN_PILE_FILING_CONCURRENCY, cards.length) }, fileNextCards),
  );
  return { filedScanIds, stopReason };
}

export async function fileScanPileGroups({
  groups,
  fileCard,
  onCardFiled,
}: FileScanPileGroupsOptions): Promise<ScanPileFilingResult> {
  const filedScanIds: string[] = [];
  const lockedCollectionGuids = new Set<string>();
  let hasGroupWithoutCollection = false;
  for (const { cards, collectionGuid } of groups) {
    if (!collectionGuid) {
      hasGroupWithoutCollection = true;
      continue;
    }
    if (lockedCollectionGuids.has(collectionGuid)) continue;
    const result = await fileScanPile({
      cards,
      fileCard: (card) => fileCard(card, collectionGuid),
      onCardFiled,
    });
    filedScanIds.push(...result.filedScanIds);
    if (result.stopReason === "locked") lockedCollectionGuids.add(collectionGuid);
    else if (result.stopReason) return { filedScanIds, stopReason: result.stopReason };
  }
  if (lockedCollectionGuids.size > 0) return { filedScanIds, stopReason: "locked" };
  return { filedScanIds, stopReason: hasGroupWithoutCollection ? "collectionUnavailable" : null };
}
