import type {
  CardSearchEmbeddings,
  OcrDiagnostics,
  OcrField,
  OcrReadout,
  OcrRegion,
  OcrRegionReadouts,
  OcrRegionTrace,
  PlayingCard,
  SearchCardMatch,
  SearchNoMatchReason,
} from "@magic-vault/shared";
import {
  CLOSE_MATCH_DELTA,
  collectionMatchLanguages,
  decodePrintingMarkGrids,
  DISTANCE_THRESHOLD,
  OCR_READOUTS_FORM_FIELD,
  OCR_READOUTS_GAME_KEY_FORM_FIELD,
  ocrRegionReadoutsSchema,
  parsePrintedLanguageCodeFormValue,
  PLAY_POKEMON_STAMP_FORM_FIELD,
  PRINTED_LANGUAGE_CODE_FORM_FIELD,
  PRINTED_LANGUAGE_CODES_BY_GAME_KEY,
  PRINTING_MARK_CONFIRM_MARGIN,
  PRINTING_MARK_MAX_LEADER_DISTANCE_GAP,
  PRINTING_MARK_REORDER_MARGIN,
  readPrintedLanguage,
  type PrintingMarkScanGrids,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import { resolveCardSearchForGame } from "../../lib/card-search/resolve";
import { searchCardsByIds } from "../../lib/card-search/stored-cards";
import {
  regularPrintingAmongMatches,
  compareTextRankedPrintings,
  readsLetteredCollectorNumber,
  sharesLeaderArt,
} from "../../lib/card-search/regular-printing-preference";
import { sameCardAsLeaderFlags } from "../../lib/card-search/same-card-group";
import {
  DUPLICATE_PRINTING_MAX_DISTANCE,
  MATCH_CONFIDENCE_TEMPERATURE,
  MATCH_MAX_DISTANCE_RATIO,
  CARD_MATCH_LIMIT,
  CARD_MATCH_RUNNER_UP_SEARCH_LIMIT,
  CARD_MATCH_WIDE_RUNNER_UP_SEARCH_LIMIT,
} from "../../lib/constants/card-search";
import { SHOW_SCAN_LOGS } from "../../lib/constants/logging";
import {
  OCR_CONFIRMED_MATCH_MAX_IMAGE_DISTANCE,
  OCR_MATCH_MAX_IMAGE_DISTANCE,
  OCR_PRINTING_CONFIRM_MIN_NAME_SCORE,
  OCR_MAX_NAME_LINES,
  OCR_NAME_CANDIDATE_LIMIT,
  OCR_NAME_MIN_LENGTH,
  OCR_NAME_LANGUAGE_MIN_SCORE,
  OCR_NAME_MIN_SIMILARITY,
  OCR_PRINTED_NUMBER_CANDIDATE_LIMIT,
  PRINTED_SET_CODE_TOKEN_MIN_LENGTH,
} from "../../lib/constants/ocr";
import {
  cardMatchSegments,
  gameHasCardsInLanguage,
  loadedCardMatchSegments,
} from "../../lib/card-match-index";
import {
  cardIdOfRow,
  cardRowDistance,
  closestPrintingInSets,
  collectorNumberOfRow,
  nameOfRow,
  setCodeOfRow,
  closestRegularPrinting,
  closestPrintingWithFlag,
  flagOfCard,
  playPokemonStampOfRow,
  printedLanguageCodeOfRow,
  printingMarkGroupsOfRow,
  dequantizedFaceEmbedding,
  faceDistance,
  faceDistanceToEmbedding,
  facesWithLeaderNameWithin,
  withExtraFaces,
  nearestCardFacesOffMainThread,
  normalizedEmbedding,
} from "../../lib/card-match-search";
import { cardsWithSimilarName } from "../../lib/card-name-trigrams";
import type {
  CardFaceMatch,
  CardMatchRowFlag,
  CardMatchSegment,
  OcrCandidateRow,
} from "../../lib/interfaces/card-match-index";
import type {
  CardMatchCandidate,
  CardMatchRow,
  CardMatchSearchResult,
  ClientPrintingMarks,
  DetectedFlagChoice,
  CardTextMatchParams,
  CardTextMatchResult,
  CollectionMatchScope,
  RegularPrintingChoice,
  TextRankedPrinting,
} from "../../lib/interfaces/card-search";
import { ocrRegions } from "../../lib/ocr";
import {
  playPokemonStampFromImageBuffer,
  printedLanguageCodeFromImageBuffer,
  scanGridsFromImageBuffer,
} from "../../lib/printing-marks/scan";
import { printingMarkReferencesFor } from "../../lib/printing-marks/references";
import { rankByPrintingMarks } from "../../lib/printing-marks/ranking";
import { withOriginalSetSymbols } from "../../lib/printing-marks/list-reprints";
import { printingMarkContenderFaces } from "../../lib/printing-marks/contenders";
import { preferClosestNameMissingUnreadWords } from "../../lib/ocr-name-choice";
import { stripLeadingZeros } from "../../lib/ocr-calibration/match";
import type { ServerTiming } from "../../lib/interfaces/server-timing";

export function normalizeForMatch(text: string): string {
  return text.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function extractOcrTokens(text: string): string[] {
  return text
    .split(/[^A-Za-z0-9]+/)
    .map(normalizeForMatch)
    .filter((token) => token.length > 0);
}

function withConfidence<T extends { distance: number }>(
  candidates: T[],
): (T & { confidence: number })[] {
  return candidates.map((c) => {
    const total = candidates.reduce(
      (sum, other) =>
        sum +
        Math.exp((c.distance - other.distance) / MATCH_CONFIDENCE_TEMPERATURE),
      0,
    );
    return { ...c, confidence: 1 / total };
  });
}

function poolDuplicatePrintings<
  T extends { confidence: number; leaderDistance: number },
>(candidates: T[]): T[] {
  const isDuplicate = (c: T) =>
    c.leaderDistance <= DUPLICATE_PRINTING_MAX_DISTANCE;
  const pooled = candidates
    .filter(isDuplicate)
    .reduce((sum, c) => sum + c.confidence, 0);
  return candidates.map((c) =>
    isDuplicate(c) ? { ...c, confidence: pooled } : c,
  );
}

export function vectorLiteral(embedding: number[] | null): string | null {
  return embedding ? `[${embedding.join(",")}]` : null;
}

export function parseEmbeddingField(value: unknown): number[] | null {
  if (typeof value !== "string" || value.length === 0) return null;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function parseClientOcrReadouts(
  body: Record<string, unknown>,
  gameKey: string,
): OcrRegionReadouts | null {
  const value = body[OCR_READOUTS_FORM_FIELD];
  if (body[OCR_READOUTS_GAME_KEY_FORM_FIELD] !== gameKey || typeof value !== "string") {
    return null;
  }
  try {
    const parsed = ocrRegionReadoutsSchema.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function parseClientPrintingMarks(
  body: Record<string, unknown>,
  gameKey: string,
): ClientPrintingMarks | null {
  if (body["printingMarksGameKey"] !== gameKey) return null;
  return {
    printingMarkGrids: decodePrintingMarkGrids(body["printingMarks"], gameKey),
    printedLanguageCode: parsePrintedLanguageCodeFormValue(
      body[PRINTED_LANGUAGE_CODE_FORM_FIELD],
    ),
    playPokemonStamp: parsePrintedLanguageCodeFormValue(
      body[PLAY_POKEMON_STAMP_FORM_FIELD],
    ),
  };
}

export function cardDistanceSql(embeddingStr: string): SQL {
  return sql`LEAST(embedding <=> ${embeddingStr}::vector(128), back_embedding <=> ${embeddingStr}::vector(128))`;
}

export function langFilter(scope: CollectionMatchScope): SQL {
  const languages = collectionMatchLanguages(scope);
  if (!languages) return sql``;
  return sql`AND lang IN (${sql.join(
    languages.map((language) => sql`${language}`),
    sql`, `,
  )})`;
}

export function matchingExclusionFilter({
  gameKey,
  lang,
}: CollectionMatchScope): SQL {
  const excludedFromMatchingSql = resolveCardSearchForGame(gameKey, lang)
    ?.adapter.excludedFromMatchingSql;
  return excludedFromMatchingSql
    ? sql`AND NOT coalesce(${excludedFromMatchingSql}, false)`
    : sql``;
}

function trimmedSetCode(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function parseSetCodeList(value: unknown): string[] {
  if (typeof value !== "string" || value.length === 0) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.flatMap((code) => trimmedSetCode(code) ?? [])
      : [];
  } catch {
    return [];
  }
}

export function parsePreferredSetCodes(
  body: Record<string, unknown>,
): string[] {
  const legacySetCode = trimmedSetCode(body["preferredSetCode"]);
  return [
    ...new Set([
      ...parseSetCodeList(body["preferredSetCodes"]),
      ...(legacySetCode ? [legacySetCode] : []),
    ]),
  ];
}

function isPreferredSetCode(setCode: string, preferredSetCodes: string[] = []) {
  const wanted = setCode.toLowerCase();
  return preferredSetCodes.some((code) => code.toLowerCase() === wanted);
}

async function rankFacesByPrintingMarks(
  { gameKey, lang }: CollectionMatchScope,
  grids: PrintingMarkScanGrids | null | undefined,
  faces: CardFaceMatch[],
  regularPrintingFace: CardFaceMatch | undefined,
) {
  const contenders = printingMarkContenderFaces(faces, regularPrintingFace);
  return rankByPrintingMarks(
    grids,
    grids && contenders.length > 1
      ? await printingMarkReferencesFor(gameKey)
      : null,
    withOriginalSetSymbols(
      contenders.map((face) => ({
        cardId: cardIdOfRow(face.segment, face.row),
        groups: printingMarkGroupsOfRow(face.segment, face.row),
        setCode: setCodeOfRow(face.segment, face.row),
        collectorNumber: collectorNumberOfRow(face.segment, face.row),
      })),
      resolveCardSearchForGame(gameKey, lang)?.adapter.printedCollectorLine,
    ),
  );
}

function matchCandidatesOf(nearest: CardFaceMatch[]): CardMatchCandidate[] {
  if (nearest.length === 0) return [];
  const leaderEmbedding = dequantizedFaceEmbedding(nearest[0]);
  return nearest.map((face) => ({
    cardId: cardIdOfRow(face.segment, face.row),
    lang: face.segment.lang,
    name: nameOfRow(face.segment, face.row),
    setCode: setCodeOfRow(face.segment, face.row),
    collectorNumber: collectorNumberOfRow(face.segment, face.row),
    rarePrinting: face.segment.rarePrinting[face.row] === 1,
    distance: face.distance,
    leaderDistance: faceDistanceToEmbedding(face, leaderEmbedding),
  }));
}

function regularPrintingOf(
  matches: CardMatchCandidate[],
  nearest: CardFaceMatch[],
  segments: CardMatchSegment[],
  query: Float32Array,
): RegularPrintingChoice | undefined {
  const [leader] = matches;
  const [leaderFace] = nearest;
  if (!leader?.rarePrinting || !leaderFace) return undefined;
  const amongMatches = regularPrintingAmongMatches(matches);
  if (amongMatches) {
    return { match: amongMatches, face: nearest[matches.indexOf(amongMatches)] };
  }
  const face = closestRegularPrinting(segments, leader.name, query);
  if (!face) return undefined;
  const leaderDistance = faceDistance(face, leaderFace);
  if (!sharesLeaderArt(leaderDistance)) return undefined;
  return {
    match: {
      cardId: cardIdOfRow(face.segment, face.row),
      lang: face.segment.lang,
      name: nameOfRow(face.segment, face.row),
      setCode: setCodeOfRow(face.segment, face.row),
      collectorNumber: collectorNumberOfRow(face.segment, face.row),
      rarePrinting: false,
      distance: face.distance,
      leaderDistance,
    },
    face,
  };
}

function collectionLanguagePrintingOf(
  matches: CardMatchCandidate[],
  isSameCardAsLeader: boolean[],
  { lang, matchAllLanguages }: CollectionMatchScope,
): CardMatchCandidate | undefined {
  const [leader] = matches;
  if (!matchAllLanguages || !leader || leader.lang === lang) return undefined;
  return matches.find(
    (match, index) =>
      isSameCardAsLeader[index] &&
      match.lang === lang &&
      match.distance - leader.distance <= CLOSE_MATCH_DELTA,
  );
}

function agreesWithDetectedFlag(
  printingFlag: boolean | null,
  detected: boolean | null,
): boolean {
  return detected === null || printingFlag === null || printingFlag === detected;
}

function printingMatchingDetectedFlag(
  leader: { cardId: string; name: string; distance: number },
  detected: boolean | null,
  flagOfRow: CardMatchRowFlag,
  segments: CardMatchSegment[],
  query: Float32Array,
  nearestDistance: number,
): DetectedFlagChoice | null {
  if (detected === null) return null;
  const leaderFlag = flagOfCard(segments, leader.cardId, flagOfRow);
  const unchanged = {
    match: { detected, cardId: null, replacedCardId: null },
    face: null,
  };
  if (leaderFlag === null || leaderFlag === detected) return unchanged;
  const face = closestPrintingWithFlag(
    segments,
    leader.name,
    flagOfRow,
    detected,
    query,
  );
  if (
    !face ||
    face.distance - nearestDistance > PRINTING_MARK_MAX_LEADER_DISTANCE_GAP
  ) {
    return unchanged;
  }
  return {
    match: {
      detected,
      cardId: cardIdOfRow(face.segment, face.row),
      replacedCardId: leader.cardId,
    },
    face,
  };
}

function withFaceAsLeader<T extends CardMatchRow>(
  rows: T[],
  face: CardFaceMatch | null | undefined,
): T[] {
  if (!face) return rows;
  const cardId = cardIdOfRow(face.segment, face.row);
  return [
    {
      ...rows[0],
      id: cardId,
      cardId,
      lang: face.segment.lang,
      setCode: setCodeOfRow(face.segment, face.row),
      distance: face.distance,
    },
    ...rows.filter((row) => row.cardId !== cardId),
  ];
}

export async function findCardMatches({
  embeddings,
  preferredSetCodes = [],
  skipsUnloadedIndex = false,
  refusesWhenSearchIsBusy = false,
  printingMarkGrids,
  printedLanguageCode = null,
  playPokemonStamp = null,
  timing,
  ...scope
}: CollectionMatchScope & {
  timing?: ServerTiming;
  embeddings: CardSearchEmbeddings;
  preferredSetCodes?: string[];
  skipsUnloadedIndex?: boolean;
  refusesWhenSearchIsBusy?: boolean;
  printingMarkGrids?: PrintingMarkScanGrids | null;
  printedLanguageCode?: boolean | null;
  playPokemonStamp?: boolean | null;
}): Promise<CardMatchSearchResult> {
  const { gameKey, lang } = scope;
  const measure = <T>(name: string, run: () => Promise<T> | T) =>
    timing ? timing.measure(name, run) : Promise.resolve(run());
  const segments = skipsUnloadedIndex
    ? loadedCardMatchSegments(scope)
    : await measure("index", () => cardMatchSegments(scope));
  const query = normalizedEmbedding(embeddings.embedding);
  const wideNearest = await measure("nearest", () =>
    nearestCardFacesOffMainThread(
      segments,
      query,
      CARD_MATCH_WIDE_RUNNER_UP_SEARCH_LIMIT,
      { refusesWhenBusy: refusesWhenSearchIsBusy },
    ),
  );
  const closeNearest = wideNearest.slice(0, CARD_MATCH_RUNNER_UP_SEARCH_LIMIT);
  let nearest =
    closeNearest.length === CARD_MATCH_RUNNER_UP_SEARCH_LIMIT &&
    sameCardAsLeaderFlags(matchCandidatesOf(closeNearest)).every(Boolean)
      ? wideNearest
      : closeNearest;
  const leaderFace = nearest[0];
  if (leaderFace) {
    nearest = await measure("sameName", () =>
      withExtraFaces(
        nearest,
        facesWithLeaderNameWithin(
          segments,
          leaderFace,
          query,
          leaderFace.distance + PRINTING_MARK_MAX_LEADER_DISTANCE_GAP,
        ),
      ),
    );
  }
  const matches = matchCandidatesOf(nearest);
  const isSameCardAsLeader = sameCardAsLeaderFlags(matches);

  const runnerUp = matches.find((_, index) => !isSameCardAsLeader[index]);
  const runnerUpDistance = runnerUp?.distance ?? null;

  const candidates = poolDuplicatePrintings(
    withConfidence(
      matches.slice(0, CARD_MATCH_LIMIT).map((match) => ({
        id: match.cardId,
        cardId: match.cardId,
        lang: match.lang,
        name: match.name,
        setCode: match.setCode,
        distance: match.distance,
        leaderDistance: match.leaderDistance,
      })),
    ),
  );

  if (SHOW_SCAN_LOGS) {
    console.log(
      `[card-search] nearest candidates for game=${gameKey} lang=${lang} (maxDistance=${DISTANCE_THRESHOLD}, maxRatio=${MATCH_MAX_DISTANCE_RATIO}, runnerUpDistance=${runnerUpDistance}):`,
    );
    console.table(candidates);
  }

  const nearestDistance = candidates[0]?.distance ?? null;
  const isAmbiguous =
    nearestDistance != null &&
    runnerUpDistance != null &&
    nearestDistance >= runnerUpDistance * MATCH_MAX_DISTANCE_RATIO;
  const rows = isAmbiguous
    ? []
    : candidates.filter((c) => c.distance < DISTANCE_THRESHOLD);
  if (rows.length === 0) {
    const reason: SearchNoMatchReason =
      nearestDistance == null
        ? "empty_index"
        : isAmbiguous
          ? "ambiguous"
          : "too_far";
    return {
      message: "Successfully searched for card.",
      success: true,
      data: null,
      nearestDistance,
      diagnostics: {
        reason,
        gameKey,
        lang,
        nearestDistance,
        runnerUpDistance,
        runnerUpName: runnerUp?.name ?? null,
        distanceThreshold: DISTANCE_THRESHOLD,
        maxDistanceRatio: MATCH_MAX_DISTANCE_RATIO,
        candidates: candidates.map(({ cardId, name, setCode, distance }) => ({
          cardId,
          name,
          setCode,
          distance,
        })),
      },
    };
  }

  const regularPrinting = regularPrintingOf(matches, nearest, segments, query);
  const regularMatch = regularPrinting?.match;
  const markRanking = await measure("printingMarks", () =>
    rankFacesByPrintingMarks(
      scope,
      printingMarkGrids,
      nearest,
      regularPrinting?.face,
    ),
  );
  const markWinner = markRanking.winnerCardId
    ? matches.find((match) => match.cardId === markRanking.winnerCardId)
    : undefined;
  const marksRejectRegular =
    !!regularMatch &&
    (markRanking.evidenceByCardId.get(regularMatch.cardId) ?? 0) <=
      -PRINTING_MARK_REORDER_MARGIN;
  const promoted =
    markWinner ??
    (marksRejectRegular ? undefined : regularMatch) ??
    collectionLanguagePrintingOf(matches, isSameCardAsLeader, scope);
  const promotedRows = promoted
    ? [
        {
          ...rows[0],
          id: promoted.cardId,
          cardId: promoted.cardId,
          lang: promoted.lang,
          name: promoted.name,
          setCode: promoted.setCode,
          distance: promoted.distance,
        },
        ...rows.filter((row) => row.cardId !== promoted.cardId),
      ]
    : rows;
  const languageCodeChoice = markWinner
    ? null
    : printingMatchingDetectedFlag(
        promotedRows[0],
        printedLanguageCode,
        printedLanguageCodeOfRow,
        segments,
        query,
        nearest[0].distance,
      );
  const languageCodeRanked = withFaceAsLeader(
    promotedRows,
    languageCodeChoice?.face,
  );
  const stampChoice = printingMatchingDetectedFlag(
    languageCodeRanked[0],
    playPokemonStamp,
    playPokemonStampOfRow,
    segments,
    query,
    nearest[0].distance,
  );
  const ranked = withFaceAsLeader(languageCodeRanked, stampChoice?.face);

  const [leader] = ranked;
  const leaderSegment = segments.find(
    (segment) => segment.lang === leader.lang,
  );
  const preferred =
    preferredSetCodes.length > 0 && leaderSegment
      ? closestPrintingInSets(
          leaderSegment,
          leader.name,
          preferredSetCodes,
          query,
        )
      : null;
  const accepted = preferred
    ? [
        {
          ...leader,
          id: cardIdOfRow(preferred.segment, preferred.row),
          cardId: cardIdOfRow(preferred.segment, preferred.row),
          distance: preferred.distance,
        },
        ...ranked.filter((row) => row.name !== leader.name),
      ]
    : ranked;

  const matchList: SearchCardMatch[] = accepted.map(
    ({ id, cardId, lang: matchLang, distance, confidence }) => ({
      id,
      cardId,
      lang: matchLang,
      distance,
      confidence,
    }),
  );

  return {
    message: "Successfully searched for card.",
    success: true,
    data: matchList.length > 0 ? matchList : null,
    nearestDistance,
    printingMarks:
      languageCodeChoice || stampChoice
        ? {
            ...markRanking.diagnostics,
            ...(languageCodeChoice ? { languageCode: languageCodeChoice.match } : {}),
            ...(stampChoice ? { playPokemonStamp: stampChoice.match } : {}),
          }
        : markRanking.diagnostics,
  };
}

export function ocrNameQueries(text: string): string[] {
  const lines = text
    .split(/\r?\n/)
    .map(cleanOcrName)
    .filter((line) => line.length >= OCR_NAME_MIN_LENGTH)
    .slice(0, OCR_MAX_NAME_LINES);
  const joined = cleanOcrName(lines.join(" "));
  return [...new Set([joined, ...lines])].filter(
    (query) => query.length >= OCR_NAME_MIN_LENGTH,
  );
}

export function cleanOcrName(text: string): string {
  return text
    .replace(/[^\p{L}\p{N}',\- ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesSetLine(setCode: string, setLineTokens: string[]): boolean {
  const code = normalizeForMatch(setCode);
  return (
    code.length >= 2 && setLineTokens.some((token) => token.includes(code))
  );
}

export function readsCollectorLineSetCode(
  setCode: string,
  printedTokens: string[],
  printedLanguageCodes: Record<string, string>,
): boolean {
  const code = normalizeForMatch(setCode);
  return (
    code.length >= PRINTED_SET_CODE_TOKEN_MIN_LENGTH &&
    printedTokens.some(
      (token, index) =>
        token === code && !!printedLanguageCodes[printedTokens[index + 1]],
    )
  );
}

export function collectorLineNumberCandidates(text: string): string[] {
  return [
    ...new Set(
      [...text.matchAll(/(\d+)\s*\/\s*\d+/g)].map((match) =>
        stripLeadingZeros(match[1]),
      ),
    ),
  ];
}

function ocrNumberCandidates(text: string): string[] {
  return (text.replace(/\/\s*\d+/g, " ").match(/\d+/g) ?? []).map(
    stripLeadingZeros,
  );
}

export function printedCollectorNumberCandidates(text: string): string[] {
  const numbersBeforeSlash = [...text.matchAll(/(\d+)\s*\//g)].map((match) =>
    stripLeadingZeros(match[1]),
  );
  return [
    ...new Set(
      numbersBeforeSlash.length > 0
        ? numbersBeforeSlash
        : ocrNumberCandidates(text),
    ),
  ];
}

export function printedSetCodeMatchLength(
  setCode: string,
  printedTokens: string[],
): number {
  const code = normalizeForMatch(setCode);
  return code.length >= 2 &&
    printedTokens.some((token) => token.startsWith(code))
    ? code.length
    : 0;
}

function matchesCollectorNumber(
  collectorNumber: string | null,
  numberCandidates: string[],
): boolean {
  const digits = collectorNumber?.match(/\d+/g)?.at(-1);
  return !!digits && numberCandidates.includes(stripLeadingZeros(digits));
}

export function printedSetTotalCandidates(text: string): number[] {
  return [
    ...new Set(
      [...text.matchAll(/\d\s*\/\s*(\d+)/g)].map((match) => Number(match[1])),
    ),
  ];
}

function matchesPrintedSetTotal(
  printedSetTotal: number,
  readSetTotals: number[],
): boolean {
  return printedSetTotal > 0 && readSetTotals.includes(printedSetTotal);
}

function contradictsPrintedSetTotal(
  printedSetTotal: number,
  readSetTotals: number[],
): boolean {
  return (
    printedSetTotal > 0 &&
    readSetTotals.length > 0 &&
    !readSetTotals.includes(printedSetTotal)
  );
}

function sharesTextEvidence(
  printing: TextRankedPrinting,
  other: TextRankedPrinting,
): boolean {
  return (
    printing.isPreferredSet === other.isPreferredSet &&
    printing.matchesPrintedPromo === other.matchesPrintedPromo &&
    printing.matchesPrintedLanguageCode === other.matchesPrintedLanguageCode &&
    printing.matchesPlayPokemonStamp === other.matchesPlayPokemonStamp &&
    printing.letteredNumberMatch === other.letteredNumberMatch &&
    printing.numberMatch === other.numberMatch &&
    printing.setTotalMatch === other.setTotalMatch
  );
}

function isLeadingPrintingConfirmed(
  printings: TextRankedPrinting[],
  marksRejectTiedPrintings: (tied: TextRankedPrinting[]) => boolean,
): boolean {
  const [leader] = printings;
  const tied = printings.filter(
    (printing) =>
      printing !== leader &&
      printing.lang === leader.lang &&
      printing.setLineMatch === leader.setLineMatch &&
      sharesTextEvidence(printing, leader),
  );
  const isUntied = tied.length === 0 || marksRejectTiedPrintings(tied);
  if (leader.numberMatch || leader.letteredNumberMatch) return isUntied;
  return (
    leader.setLineMatch &&
    isUntied &&
    printings.filter(
      (printing) => printing.printedSetCode === leader.printedSetCode,
    ).length === 1
  );
}

function leadingCollectorNumber(collectorNumber: string | null): string | null {
  const digits = collectorNumber?.match(/[0-9]+/)?.[0];
  return digits ? digits.replace(/^0+(?=[0-9])/, "") : null;
}

function onlyLanguageWithName(
  segments: CardMatchSegment[],
  rowsWithName: OcrCandidateRow[],
  nameScore: number,
): string | null {
  if (nameScore < OCR_NAME_LANGUAGE_MIN_SCORE) return null;
  if (new Set(segments.map((segment) => segment.lang)).size < 2) return null;
  const languages = new Set(rowsWithName.map(({ segment }) => segment.lang));
  return languages.size === 1 ? [...languages][0] : null;
}

export async function findCardMatchesByText(
  params: CardTextMatchParams,
): Promise<CardTextMatchResult> {
  return findCardMatchesByTextInSegments(
    await cardMatchSegments(params),
    params,
  );
}

export async function findCardMatchesByTextInSegments(
  segments: CardMatchSegment[],
  {
  embeddings,
  readout,
  preferredSetCodes,
  printedPromo = null,
  printedLanguageCode = null,
  playPokemonStamp = null,
  printingMarkGrids,
  ...scope
  }: CardTextMatchParams,
): Promise<CardTextMatchResult> {
  const nameQueries = ocrNameQueries(readout.name);
  const noMatch: CardTextMatchResult = {
    message: "No card matched the text on the card.",
    success: true,
    data: null,
    nearestDistance: null,
    ocr: { readout, matchedName: null, nameScore: null },
  };
  if (nameQueries.length === 0) return noMatch;

  const query = normalizedEmbedding(embeddings.embedding);
  const setLineTokens = extractOcrTokens(readout.setLine);
  const numberCandidates = ocrNumberCandidates(
    readout.number || readout.setLine,
  );
  const adapter = resolveCardSearchForGame(scope.gameKey, scope.lang)?.adapter;
  const readsCollectorLineStrictly =
    !!adapter?.confirmsPrintingOnlyFromCollectorLine;
  const collectorLineTokens = extractOcrTokens(
    [readout.setLine, readout.number].join("\n"),
  );
  const collectorLineNumbers = collectorLineNumberCandidates(
    readout.number || readout.setLine,
  );
  const printedLanguageCodes =
    PRINTED_LANGUAGE_CODES_BY_GAME_KEY[scope.gameKey] ?? {};
  const setLineMatchOf = (setCode: string) =>
    readsCollectorLineStrictly
      ? readsCollectorLineSetCode(
          setCode,
          collectorLineTokens,
          printedLanguageCodes,
        )
      : matchesSetLine(setCode, setLineTokens);
  const numberCandidatesOf = (setLineMatch: boolean) =>
    readsCollectorLineStrictly && !setLineMatch
      ? collectorLineNumbers
      : numberCandidates;
  const readSetTotals = printedSetTotalCandidates(
    readout.number || readout.setLine,
  );

  const nameOf = ({ segment, row }: OcrCandidateRow) => nameOfRow(segment, row);
  let rows: (OcrCandidateRow & { score: number })[] = [];
  let rowsWithBestName: OcrCandidateRow[] = [];
  let bestNameScore = 0;
  for (const nameQuery of nameQueries) {
    const matches = cardsWithSimilarName(
      segments,
      nameQuery,
      OCR_NAME_MIN_SIMILARITY,
    )
      .map((match) => ({
        ...match,
        distance: cardRowDistance(match.segment, match.row, query),
      }))
      .sort((a, b) => b.score - a.score || a.distance - b.distance);
    if (
      matches.length > 0 &&
      (rows.length === 0 || matches[0].score > bestNameScore)
    ) {
      bestNameScore = matches[0].score;
      rows = preferClosestNameMissingUnreadWords(
        matches,
        nameOf,
        nameQuery,
      ).slice(0, OCR_NAME_CANDIDATE_LIMIT);
      rowsWithBestName = matches;
    }
  }
  if (rows.length === 0) return noMatch;

  const matchedName = nameOf(rows[0]);
  const nameScore = rows[0].score;
  const nameLanguage = onlyLanguageWithName(
    segments,
    rowsWithBestName.filter((candidate) => nameOf(candidate) === matchedName),
    nameScore,
  );

  const textRankedPrintings: TextRankedPrinting[] = rowsWithBestName
    .filter((candidate) => nameOf(candidate) === matchedName)
    .map(({ segment, row, distance }) => {
      const setCode = setCodeOfRow(segment, row);
      const collectorNumber = collectorNumberOfRow(segment, row);
      const printedCollectorLine = adapter?.printedCollectorLine?.(
        setCode,
        collectorNumber,
      );
      const printedSetCode = printedCollectorLine?.setCode ?? setCode;
      const printedCollectorNumber = printedCollectorLine
        ? printedCollectorLine.collectorNumber
        : collectorNumber;
      const setLineMatch = setLineMatchOf(printedSetCode);
      return {
        id: cardIdOfRow(segment, row),
        cardId: cardIdOfRow(segment, row),
        lang: segment.lang,
        setCode,
        collectorNumber,
        printedSetCode,
        distance,
        setLineMatch,
        setTotalMatch: matchesPrintedSetTotal(
          segment.printedSetTotals[row],
          readSetTotals,
        ),
        letteredNumberMatch: readsLetteredCollectorNumber(
          printedCollectorNumber,
          readout.number || readout.setLine,
        ),
        numberMatch:
          matchesCollectorNumber(
            printedCollectorNumber,
            numberCandidatesOf(setLineMatch),
          ) &&
          !contradictsPrintedSetTotal(segment.printedSetTotals[row], readSetTotals),
        isPreferredSet: isPreferredSetCode(setCode, preferredSetCodes),
        matchesPrintedPromo:
          printedPromo == null ||
          (segment.promoPrinting[row] === 1) === printedPromo,
        matchesPrintedLanguageCode: agreesWithDetectedFlag(
          printedLanguageCodeOfRow(segment, row),
          printedLanguageCode,
        ),
        matchesPlayPokemonStamp: agreesWithDetectedFlag(
          playPokemonStampOfRow(segment, row),
          playPokemonStamp,
        ),
        rarePrinting: segment.rarePrinting[row] === 1,
        printingMarkGroups: printingMarkGroupsOfRow(segment, row),
      };
    })
    .sort(compareTextRankedPrintings);
  const [textLeader] = textRankedPrintings;
  const contenders = textRankedPrintings
    .filter((printing) => sharesTextEvidence(printing, textLeader))
    .slice(0, OCR_NAME_CANDIDATE_LIMIT);
  const markRanking = rankByPrintingMarks(
    printingMarkGrids,
    printingMarkGrids && contenders.length > 1
      ? await printingMarkReferencesFor(scope.gameKey)
      : null,
    withOriginalSetSymbols(
      contenders.map((printing) => ({
        cardId: printing.cardId,
        groups: printing.printingMarkGroups,
        setCode: printing.setCode,
        collectorNumber: printing.collectorNumber,
      })),
      adapter?.printedCollectorLine,
    ),
  );
  const markWinner = textRankedPrintings.find(
    (printing) => printing.cardId === markRanking.winnerCardId,
  );
  const printings = markWinner
    ? [
        markWinner,
        ...textRankedPrintings.filter((printing) => printing !== markWinner),
      ]
    : textRankedPrintings;

  const ocr: OcrDiagnostics = {
    readout,
    matchedName,
    nameScore,
    nameLanguage,
    printingConfirmed:
      ((readsCollectorLineStrictly ||
        nameScore >= OCR_PRINTING_CONFIRM_MIN_NAME_SCORE) &&
        isLeadingPrintingConfirmed(
          printings,
          (tied) =>
            !markWinner &&
            tied.every(
              (printing) =>
                (markRanking.evidenceByCardId.get(printing.cardId) ??
                  Number.POSITIVE_INFINITY) <= -PRINTING_MARK_CONFIRM_MARGIN,
            ),
        )) ||
      markRanking.diagnostics.confirmed,
  };

  const data: SearchCardMatch[] = withConfidence(
    printings.slice(0, CARD_MATCH_LIMIT),
  ).map(({ id, cardId, lang, distance, confidence }) => ({
    id,
    cardId,
    lang,
    distance,
    confidence,
  }));

  return {
    message: "Matched card by the text on the card.",
    success: true,
    data,
    nearestDistance: printings[0].distance,
    ocr,
    printingMarks: markRanking.diagnostics,
  };
}

async function findCardMatchesByPrintedSetAndNumber({
  embeddings,
  readout,
  preferredSetCodes,
  ...scope
}: CardTextMatchParams): Promise<CardTextMatchResult> {
  const printedText = [readout.setLine, readout.number]
    .filter(Boolean)
    .join("\n");
  const numberCandidates = new Set(
    printedCollectorNumberCandidates(printedText),
  );
  const noMatch: CardTextMatchResult = {
    message: "No card matched the set code and number on the card.",
    success: true,
    data: null,
    nearestDistance: null,
    ocr: { readout, matchedName: null, nameScore: null },
  };
  if (numberCandidates.size === 0) return noMatch;

  const segments = await cardMatchSegments(scope);
  const query = normalizedEmbedding(embeddings.embedding);
  const printedTokens = extractOcrTokens(printedText);
  const rows: OcrCandidateRow[] = [];
  for (const segment of segments) {
    for (let row = 0; row < segment.rowCount; row++) {
      const number = leadingCollectorNumber(collectorNumberOfRow(segment, row));
      if (number && numberCandidates.has(number)) {
        rows.push({
          segment,
          row,
          distance: cardRowDistance(segment, row, query),
        });
      }
    }
  }
  if (rows.length === 0) return noMatch;

  const printings = rows
    .sort((a, b) => a.distance - b.distance)
    .slice(0, OCR_PRINTED_NUMBER_CANDIDATE_LIMIT)
    .map(({ segment, row, distance }) => ({
      id: cardIdOfRow(segment, row),
      cardId: cardIdOfRow(segment, row),
      lang: segment.lang,
      distance,
      setCodeMatchLength: printedSetCodeMatchLength(
        setCodeOfRow(segment, row),
        printedTokens,
      ),
      isPreferredSet: isPreferredSetCode(
        setCodeOfRow(segment, row),
        preferredSetCodes,
      ),
    }))
    .sort(
      (a, b) =>
        Number(b.isPreferredSet) - Number(a.isPreferredSet) ||
        b.setCodeMatchLength - a.setCodeMatchLength ||
        a.distance - b.distance,
    );

  const data: SearchCardMatch[] = withConfidence(
    printings.slice(0, CARD_MATCH_LIMIT),
  ).map(({ id, cardId, lang, distance, confidence }) => ({
    id,
    cardId,
    lang,
    distance,
    confidence,
  }));

  return {
    message: "Matched card by the set code and number on the card.",
    success: true,
    data,
    nearestDistance: printings[0].distance,
    ocr: {
      readout,
      matchedName: null,
      nameScore: null,
      printingConfirmed: printings[0].setCodeMatchLength > 0,
    },
  };
}

function withoutDistantTextMatch(
  result: CardTextMatchResult,
): CardTextMatchResult {
  const leader = result.data?.[0];
  const maxImageDistance = result.ocr.printingConfirmed
    ? OCR_CONFIRMED_MATCH_MAX_IMAGE_DISTANCE
    : OCR_MATCH_MAX_IMAGE_DISTANCE;
  if (leader && leader.distance > maxImageDistance) {
    return {
      message: "The card matched by text looks too different from the scan.",
      success: true,
      data: null,
      nearestDistance: leader.distance,
      ocr: result.ocr,
    };
  }
  return result;
}

function mergeReadouts(primary: OcrReadout, fallback: OcrReadout): OcrReadout {
  const merge = (field: OcrField) =>
    [primary[field], fallback[field]].filter(Boolean).join("\n");
  return {
    name: merge("name"),
    setLine: merge("setLine"),
    number: merge("number"),
    language: merge("language"),
  };
}

function isCloserTextMatch(
  candidate: CardTextMatchResult,
  current: CardTextMatchResult,
): boolean {
  if (!candidate.data) return false;
  if (!current.data) return true;
  const candidateConfirmed = !!candidate.ocr.printingConfirmed;
  const currentConfirmed = !!current.ocr.printingConfirmed;
  if (candidateConfirmed !== currentConfirmed) return candidateConfirmed;
  return candidate.data[0].distance < current.data[0].distance;
}

export async function findCardMatchesByOcr(
  buffer: Buffer,
  regions: OcrRegion[],
  params: Omit<CardTextMatchParams, "readout">,
  trace?: OcrRegionTrace[],
): Promise<CardTextMatchResult> {
  const [
    { primary, fallback, regions: readRegions },
    printingMarkGrids,
    printedLanguageCode,
    playPokemonStamp,
  ] = await Promise.all([
    params.clientOcrReadouts ??
      ocrRegions(buffer, regions, trace, params.refusesWhenOcrIsBusy),
    params.printingMarkGrids === undefined
      ? scanGridsFromImageBuffer(params.gameKey, buffer)
      : params.printingMarkGrids,
    params.printedLanguageCode === undefined
      ? printedLanguageCodeFromImageBuffer(params.gameKey, buffer)
      : params.printedLanguageCode,
    params.playPokemonStamp === undefined
      ? playPokemonStampFromImageBuffer(params.gameKey, buffer)
      : params.playPokemonStamp,
  ]);
  const readout = mergeReadouts(primary, fallback);
  const printedLanguageCodeScope = await printedLanguageScope(params, readout);
  const scopedParams = printedLanguageCodeScope
    ? { ...params, lang: printedLanguageCodeScope, matchAllLanguages: false }
    : params;
  const adapter = resolveCardSearchForGame(
    params.gameKey,
    params.lang,
  )?.adapter;
  const printedPromo =
    adapter?.readPrintedPromoMarker?.(readout.setLine) ?? null;
  const withReadRegions = async (
    result: CardTextMatchResult,
  ): Promise<CardTextMatchResult> => {
    const scopedToPrintedLanguage =
      printedLanguageCodeScope ??
      (result.data ? (result.ocr.nameLanguage ?? null) : null);
    const ocr = {
      ...result.ocr,
      regions: readRegions,
      printedPromo,
      scopedToPrintedLanguage,
    };
    if (!printedLanguageCodeScope || result.data) return { ...result, ocr };
    const imageMatchInPrintedLanguage = await findCardMatches({
      ...scopedParams,
      printingMarkGrids,
      printedLanguageCode,
      playPokemonStamp,
    });
    return imageMatchInPrintedLanguage.data
      ? { ...imageMatchInPrintedLanguage, ocr }
      : { ...result, ocr };
  };
  if (adapter?.ocrMatchesByPrintedSetAndNumber) {
    return withReadRegions(
      withoutDistantTextMatch(
        await findCardMatchesByPrintedSetAndNumber({
          ...scopedParams,
          readout,
        }),
      ),
    );
  }
  const nameCandidates = [
    { name: primary.name, fromFallback: false },
    { name: fallback.name, fromFallback: true },
  ].filter(
    (candidate, index, all) =>
      candidate.name &&
      all.findIndex((other) => other.name === candidate.name) === index,
  );
  const textParams = {
    ...scopedParams,
    printedPromo,
    printedLanguageCode,
    playPokemonStamp,
    printingMarkGrids,
  };
  if (nameCandidates.length === 0) {
    return withReadRegions(
      await findCardMatchesByText({ ...textParams, readout }),
    );
  }

  const results = await Promise.all(
    nameCandidates.map(async ({ name, fromFallback }) => ({
      fromFallback,
      result: await findCardMatchesByText({
        ...textParams,
        readout: { ...readout, name },
      }),
    })),
  );
  const closest = results.reduce((best, candidate) =>
    isCloserTextMatch(candidate.result, best.result) ? candidate : best,
  );
  return withReadRegions(
    withoutDistantTextMatch({
      ...closest.result,
      ocr: {
        ...closest.result.ocr,
        readout,
        usedFallback: closest.fromFallback,
      },
    }),
  );
}

async function printedLanguageScope(
  params: Omit<CardTextMatchParams, "readout">,
  readout: OcrReadout,
): Promise<string | null> {
  const { gameKey } = params;
  if (!params.matchAllLanguages) return null;
  const printedLanguage = readPrintedLanguage(gameKey, readout.language);
  if (!printedLanguage) return null;
  if (collectionMatchLanguages(params)?.includes(printedLanguage) === false) return null;
  return (await gameHasCardsInLanguage(gameKey, printedLanguage))
    ? printedLanguage
    : null;
}

export async function attachMatchedCards<T extends CardMatchSearchResult>(
  result: T,
  gameKey: string,
  lang: string,
): Promise<T> {
  const matches = result.data;
  if (!matches || matches.length === 0) return result;

  const leaderDistance = matches[0].distance;
  const isClose = (match: SearchCardMatch) =>
    match.distance - leaderDistance <= CLOSE_MATCH_DELTA;
  const matchLang = (match: SearchCardMatch) => match.lang ?? lang;
  const closeMatches = matches.filter(isClose);
  const cardsByLang = new Map(
    await Promise.all(
      [...new Set(closeMatches.map(matchLang))].map(async (cardLang) => {
        const resolved = resolveCardSearchForGame(gameKey, cardLang);
        const cards = resolved
          ? await searchCardsByIds(
              resolved,
              closeMatches
                .filter((match) => matchLang(match) === cardLang)
                .map((match) => match.cardId),
            )
          : new Map<string, PlayingCard>();
        return [cardLang, cards] as const;
      }),
    ),
  );
  const data = matches.map((match) => {
    const cardLang = matchLang(match);
    const card = isClose(match)
      ? cardsByLang.get(cardLang)?.get(match.cardId)
      : undefined;
    if (!card) return match;
    return {
      ...match,
      card: { ...card, lang: cardLang },
    };
  });
  return { ...result, data };
}
