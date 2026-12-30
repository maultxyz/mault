import { consensusAttemptLimit } from "./scan-decisions";
import { pickConsensus } from "./consensus";
import { isStrongerTextMatch } from "./text-match";
import { gameReadsPrintedLanguage } from "./card-language";
import { withSessionFinishLeader } from "./card-finishes";
import {
  CLOSE_MATCH_DELTA,
  CONFIDENT_IMAGE_PRINTING_MIN_CONFIDENCE,
  DISTANCE_THRESHOLD,
  UNCONFIRMED_TEXT_MATCH_MAX_DISTANCE_GAP,
} from "./constants/ocr-regions.constant";
import {
  IDENTIFY_REQUEST_RETRY_DELAYS_MS,
  PREFERRED_ORIENTATION_MAX_DISTANCE,
} from "./constants/scanner.constant";
import { PRINTING_MARK_CONFIRM_MARGIN } from "./constants/printing-regions.constant";
import { RETRYABLE_HTTP_STATUSES } from "./constants/app-stream.constant";
import { OrgAccessLockError } from "./org-access-lock";
import { httpStatusOfError, randomizedDelayMs } from "./retry-policy";
import type {
  CardSearchResult,
  CardTextSearchResult,
  SearchCardMatch,
} from "./interfaces/api.interface";
import type { PlayingCardWithDistance } from "./interfaces/card.interface";
import type {
  IdentifyRequestAttempt,
  IdentifyRequestRetryOptions,
  LookupMatchedCard,
  OrientedSearchCandidate,
  ResolvedCardSearchMatches,
  ScanAttemptResult,
  ScanImageCandidate,
  ScanImageSearchOptions,
  ScanImageSearchOutcome,
  ScanConsensusOutcome,
  ScanOrientation,
  ScanMatchDetails,
  ScanOcrMode,
} from "./interfaces/scan-identify.interface";
import type { OcrDiagnostics } from "./interfaces/ocr-region.interface";
import type { PrintingMarkMatch } from "./interfaces/printing-regions.interface";
import type {
  ScanAttemptDiagnostic,
  ScanVectorizeSource,
} from "./interfaces/scanner.interface";

export function hasCardMatch(result: CardSearchResult): boolean {
  return (result.data?.length ?? 0) > 0;
}

export function isCardBackResult(result: CardSearchResult): boolean {
  return result.diagnostics?.reason === "card_back";
}

export async function imageResultWithParallelText<Text>(
  imageSearch: Promise<CardSearchResult>,
  textRead: Promise<Text> | undefined,
): Promise<[CardSearchResult, Text | undefined]> {
  textRead?.catch(() => undefined);
  const result = await imageSearch;
  return [result, isCardBackResult(result) ? undefined : await textRead];
}

function printingMarksSettledLeader(
  marks: PrintingMarkMatch,
  leaderCardId: string,
): string[] | null {
  if (marks.confirmed && marks.cardId === leaderCardId) {
    const winner = marks.candidates.find(
      (candidate) => candidate.cardId === leaderCardId,
    );
    const othersStayBehind = marks.candidates.every(
      (candidate) =>
        candidate === winner ||
        candidate.evidence <= marks.evidence - PRINTING_MARK_CONFIRM_MARGIN,
    );
    return othersStayBehind && marks.replacedCardId
      ? [marks.replacedCardId, ...marks.candidates.map(({ cardId }) => cardId)]
      : null;
  }
  const keptLeader =
    marks.cardId === null &&
    marks.replacedCardId === leaderCardId &&
    marks.candidates.length > 0 &&
    marks.candidates.every(
      (candidate) => candidate.evidence <= -PRINTING_MARK_CONFIRM_MARGIN,
    );
  return keptLeader
    ? [leaderCardId, ...marks.candidates.map(({ cardId }) => cardId)]
    : null;
}

export function printingMarksSettleCloseMatches(
  result: CardSearchResult,
): boolean {
  const [leader, ...others] = result.data ?? [];
  if (!leader || !result.printingMarks) return false;
  const compared = printingMarksSettledLeader(
    result.printingMarks,
    leader.cardId,
  );
  return (
    !!compared &&
    others.every(
      (match) =>
        match.distance - leader.distance > CLOSE_MATCH_DELTA ||
        compared.includes(match.cardId),
    )
  );
}

export function needsTextSearch(result: CardSearchResult): boolean {
  const reason = result.diagnostics?.reason;
  if (reason === "too_far" || reason === "ambiguous") return true;
  const [leader, runnerUp] = result.data ?? [];
  return (
    leader != null &&
    runnerUp != null &&
    runnerUp.distance - leader.distance <= CLOSE_MATCH_DELTA &&
    !printingMarksSettleCloseMatches(result)
  );
}

export function scanOcrMode(
  settings:
    | { ocrEnabled: boolean; highAccuracyScans?: boolean }
    | null
    | undefined,
  gameSupportsOcr: boolean,
  readsPrintedLanguageEveryScan = false,
): ScanOcrMode {
  if (!settings?.ocrEnabled || !gameSupportsOcr) return "off";
  return settings.highAccuracyScans || readsPrintedLanguageEveryScan
    ? "every-scan"
    : "when-unsure";
}

export function readsPrintedLanguageEveryScan(
  collection: { matchAllLanguages?: boolean; matchLanguages?: string[] } | null | undefined,
  gameKey: string | null | undefined,
): boolean {
  return (
    !!collection?.matchAllLanguages &&
    collection.matchLanguages?.length !== 1 &&
    !!gameKey &&
    gameReadsPrintedLanguage(gameKey)
  );
}

function imageMatchIsInOtherLanguage(
  imageResult: CardSearchResult,
  printedLanguage: string | null | undefined,
): boolean {
  const leader = imageResult.data?.[0];
  if (!printedLanguage || !leader) return false;
  return (leader.lang ?? leader.card?.lang) !== printedLanguage;
}

function textMatchLooksClearlyWorseThanImageMatch(
  imageResult: CardSearchResult,
  textResult: CardSearchResult | null | undefined,
): boolean {
  const imageLeader = imageResult.data?.[0];
  const textLeader = textResult?.data?.[0];
  if (!imageLeader || !textLeader) return false;
  return (
    textLeader.distance - imageLeader.distance >
    UNCONFIRMED_TEXT_MATCH_MAX_DISTANCE_GAP
  );
}

export function prefersTextMatch(
  imageResult: CardSearchResult,
  textOcr:
    | { printingConfirmed?: boolean; scopedToPrintedLanguage?: string | null }
    | null
    | undefined,
  textResult?: CardSearchResult | null,
): boolean {
  if (textOcr?.printingConfirmed) return true;
  if (imageMatchIsInOtherLanguage(imageResult, textOcr?.scopedToPrintedLanguage))
    return true;
  return (
    needsTextSearch(imageResult) &&
    !textMatchLooksClearlyWorseThanImageMatch(imageResult, textResult)
  );
}

export function textPickDisagreesWithConfidentImageMatch(
  imageResult: CardSearchResult,
  textResult: CardSearchResult | null | undefined,
  textOcr: { scopedToPrintedLanguage?: string | null } | null | undefined,
): boolean {
  const imageLeader = imageResult.data?.[0];
  const textLeader = textResult?.data?.[0];
  if (!imageLeader || !textLeader || imageLeader.cardId === textLeader.cardId)
    return false;
  if (imageMatchIsInOtherLanguage(imageResult, textOcr?.scopedToPrintedLanguage))
    return false;
  if (
    imageResult.diagnostics?.reason === "ambiguous" ||
    imageResult.diagnostics?.reason === "too_far" ||
    imageLeader.confidence < CONFIDENT_IMAGE_PRINTING_MIN_CONFIDENCE
  )
    return false;
  const textLeaderInImage = imageResult.data?.find(
    (match) => match.cardId === textLeader.cardId,
  );
  return (
    !textLeaderInImage || textLeaderInImage.confidence < imageLeader.confidence
  );
}

export function pickUnmatchedRetryMatch(
  imageResult: CardSearchResult,
  textResult: CardTextSearchResult | null,
): "text" | "image" | null {
  if (
    textResult &&
    hasCardMatch(textResult) &&
    prefersTextMatch(imageResult, textResult.ocr, textResult)
  ) {
    return "text";
  }
  return hasCardMatch(imageResult) ? "image" : null;
}

export function pickBetterOrientation<T extends OrientedSearchCandidate>(
  upright: T,
  rotated: T,
): T & { alternate: T } {
  const rotatedWins =
    hasCardMatch(upright.result) !== hasCardMatch(rotated.result)
      ? hasCardMatch(rotated.result)
      : (rotated.result.nearestDistance ?? Number.POSITIVE_INFINITY) <
        (upright.result.nearestDistance ?? Number.POSITIVE_INFINITY);
  return rotatedWins
    ? { ...rotated, alternate: upright }
    : { ...upright, alternate: rotated };
}

export function closeCardSearchMatches(
  result: CardSearchResult,
): SearchCardMatch[] {
  const data = result.data ?? [];
  return data.filter(
    (match) => match.distance - data[0].distance <= CLOSE_MATCH_DELTA,
  );
}

export async function resolveCardSearchMatches(
  result: CardSearchResult,
  lookupMatchedCard: LookupMatchedCard,
  sessionFoilType: string | null = null,
): Promise<ResolvedCardSearchMatches> {
  const data = result.data;
  if (!data || data.length === 0) {
    return {
      card: null,
      alternativeMatches: [],
      noMatchReason: result.diagnostics?.reason ?? "too_far",
      candidates: [],
    };
  }
  const candidates = data.map((match) => ({
    cardId: match.cardId,
    name: match.card?.name ?? null,
    distance: match.distance,
    confidence: match.confidence,
  }));
  const closeMatches = closeCardSearchMatches(result);
  const resolved = await Promise.all(
    closeMatches.map(async (match): Promise<PlayingCardWithDistance | null> => {
      const card =
        match.card ?? (await lookupMatchedCard(match).catch(() => null));
      return card
        ? { ...card, distance: match.distance, confidence: match.confidence }
        : null;
    }),
  );
  const cards = resolved.filter(
    (card): card is PlayingCardWithDistance => card !== null,
  );
  if (cards.length === 0) {
    return {
      card: null,
      alternativeMatches: [],
      noMatchReason: "lookup_failed",
      lookupFailedCardIds: closeMatches.map((match) => match.cardId),
      candidates,
    };
  }
  const [card, ...alternativeMatches] = withSessionFinishLeader(
    cards,
    sessionFoilType,
  );
  return { card, alternativeMatches, noMatchReason: null, candidates };
}

function toAttemptDiagnostics(
  attempts: ScanAttemptResult[],
): ScanAttemptDiagnostic[] {
  return attempts.map((attempt) => ({
    reason: attempt.noMatchReason,
    cardId: attempt.card?.id ?? null,
    cardName: attempt.card?.name ?? null,
    distance: attempt.topDistance,
  }));
}

export function toScanMatchDetails(
  attempt: ScanAttemptResult,
  attempts: ScanAttemptResult[],
  matchesNeeded: number,
  vectorizedOn: ScanVectorizeSource,
): ScanMatchDetails {
  if (attempt.card) {
    return {
      matched: {
        lowConfidenceMatch: attempt.lowConfidenceMatch,
        diagnostics: {
          matchedBy: attempt.matchedBy,
          vectorizedOn,
          detection: attempt.detection,
          orientation: attempt.orientation,
          matchesNeeded,
          attempts: toAttemptDiagnostics(attempts),
          candidates: attempt.candidates,
          ocr: attempt.ocr,
          stampDetection: attempt.stampDetection ?? null,
          printedFoilMarker: attempt.printedFoilMarker ?? null,
          printingMarks: attempt.printingMarks ?? null,
        },
      },
      noMatch: null,
    };
  }
  const search = attempt.search
    ? (({ embedding: _embedding, ...rest }) => rest)(attempt.search)
    : null;
  return {
    matched: null,
    noMatch: {
      embedding: attempt.embedding,
      diagnostics: {
        reason: attempts.some((other) => other.card)
          ? "no_consensus"
          : (attempt.noMatchReason ?? "too_far"),
        search,
        detection: attempt.detection,
        orientation: attempt.orientation,
        matchesNeeded,
        attempts: toAttemptDiagnostics(attempts),
        lookupFailedCardIds: attempt.lookupFailedCardIds,
        ocr: attempt.ocr,
      },
    },
  };
}

export function isUnsureImageMatch(result: CardSearchResult): boolean {
  return hasCardMatch(result) && needsTextSearch(result);
}

function isSureImageMatch(result: CardSearchResult): boolean {
  return (
    hasCardMatch(result) &&
    !needsTextSearch(result) &&
    !isCardBackResult(result)
  );
}

export function isConfidentOrientationMatch(result: CardSearchResult): boolean {
  const leader = result.data?.[0];
  return leader != null && leader.distance <= PREFERRED_ORIENTATION_MAX_DISTANCE;
}

function endsOrientationSearch(result: CardSearchResult): boolean {
  return isConfidentOrientationMatch(result) || isCardBackResult(result);
}

export function isScanOrientationDetermined(
  pick: OrientedSearchCandidate,
  alternate: OrientedSearchCandidate | null,
): boolean {
  return (
    alternate === null ||
    (hasCardMatch(pick.result) && !hasCardMatch(alternate.result))
  );
}

export async function searchScanOrientations<T extends OrientedSearchCandidate>(
  checkBothOrientations: boolean,
  search: (
    orientation: ScanOrientation,
    reportImageResult: (imageResult: CardSearchResult) => void,
  ) => Promise<T>,
  preferredOrientation: ScanOrientation | null = null,
): Promise<T & { alternate: T | null }> {
  const ignoreImageResult = () => {};
  if (!checkBothOrientations)
    return { ...(await search("upright", ignoreImageResult)), alternate: null };
  if (preferredOrientation) {
    let otherSearch: Promise<T> | null = null;
    const searchOther = () => {
      if (!otherSearch) {
        otherSearch = search(
          preferredOrientation === "upright" ? "rotated" : "upright",
          ignoreImageResult,
        );
        otherSearch.catch(() => undefined);
      }
      return otherSearch;
    };
    const preferred = await search(preferredOrientation, (imageResult) => {
      if (!endsOrientationSearch(imageResult)) void searchOther();
    });
    if (endsOrientationSearch(preferred.result) && !otherSearch)
      return { ...preferred, alternate: null };
    const other = await searchOther();
    return preferredOrientation === "upright"
      ? pickBetterOrientation(preferred, other)
      : pickBetterOrientation(other, preferred);
  }
  const [upright, rotated] = await Promise.all([
    search("upright", ignoreImageResult),
    search("rotated", ignoreImageResult),
  ]);
  return pickBetterOrientation(upright, rotated);
}

export class ScanIdentifyRequestError extends Error {
  readonly cause: unknown;

  constructor(cause: unknown) {
    super(cause instanceof Error ? cause.message : "The scan request failed.");
    this.name = "ScanIdentifyRequestError";
    this.cause = cause;
  }
}

export function isRetryableIdentifyError(error: unknown): boolean {
  if (error instanceof OrgAccessLockError) return false;
  const status = httpStatusOfError(error);
  return status === null || RETRYABLE_HTTP_STATUSES.includes(status);
}

export async function requestIdentifyWithRetries<T>(
  send: (request: IdentifyRequestAttempt) => Promise<T>,
  {
    retryDelaysMs = IDENTIFY_REQUEST_RETRY_DELAYS_MS,
    timeoutsMs,
    wait = (delayMs) =>
      new Promise<void>((resolve) => setTimeout(resolve, randomizedDelayMs(delayMs))),
  }: IdentifyRequestRetryOptions = {},
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await send({
        attempt,
        timeoutMs: timeoutsMs?.[Math.min(attempt, timeoutsMs.length - 1)],
      });
    } catch (error) {
      if (attempt >= retryDelaysMs.length || !isRetryableIdentifyError(error))
        throw new ScanIdentifyRequestError(error);
      await wait(retryDelaysMs[attempt]);
    }
  }
}

function startsTextBeforeOtherOrientation(
  candidate: ScanImageCandidate,
): boolean {
  return (
    candidate.textResult === undefined &&
    !!candidate.embedding &&
    hasCardMatch(candidate.result) &&
    needsTextSearch(candidate.result) &&
    !isConfidentOrientationMatch(candidate.result)
  );
}

export async function identifyScanImage<T extends ScanImageCandidate>(
  options: ScanImageSearchOptions<T>,
): Promise<ScanImageSearchOutcome<T>> {
  const preferredOrientation = options.preferredOrientation ?? null;
  const readsTextWhenUnsure =
    typeof options.ocrMode === "function"
      ? false
      : (options.ocrMode ?? (options.ocrEnabled ? "when-unsure" : "off")) ===
        "when-unsure";
  const earlyTexts = new Map<
    ScanOrientation,
    Promise<(T & { ocr: OcrDiagnostics | null }) | null>
  >();
  const routesEarlyBeforeEveryScanText =
    !!options.routesEarlyBeforeEveryScanText &&
    !!options.onImageMatchBeforeText;
  let routedEarly = false;
  const routeEarlyWhenSure = (
    orientation: ScanOrientation,
    imageResult: CardSearchResult,
    candidate: T | undefined,
  ) => {
    if (
      routedEarly ||
      !routesEarlyBeforeEveryScanText ||
      !candidate ||
      !isSureImageMatch(imageResult) ||
      (options.checkBothOrientations &&
        (orientation !== preferredOrientation ||
          !isConfidentOrientationMatch(imageResult)))
    )
      return;
    routedEarly = true;
    options.onImageMatchBeforeText?.({
      ...candidate,
      result: imageResult,
      alternate: null,
    });
  };
  const image = await searchScanOrientations<T>(
    options.checkBothOrientations,
    async (orientation, reportImageResult) => {
      const candidate = await options.search(
        orientation,
        (imageResult, candidate) => {
          reportImageResult(imageResult);
          if (options.ocrMode === "every-scan")
            routeEarlyWhenSure(orientation, imageResult, candidate);
        },
      );
      if (
        readsTextWhenUnsure &&
        options.readText &&
        options.checkBothOrientations &&
        orientation === preferredOrientation &&
        startsTextBeforeOtherOrientation(candidate)
      ) {
        const reading = options.readText(candidate);
        reading.catch(() => undefined);
        earlyTexts.set(orientation, reading);
      }
      return candidate;
    },
    preferredOrientation,
  );
  const mode = isCardBackResult(image.result)
    ? "off"
    : typeof options.ocrMode === "function"
      ? options.ocrMode(image)
      : (options.ocrMode ?? (options.ocrEnabled ? "when-unsure" : "off"));
  if (
    mode === "off" ||
    (mode === "when-unsure" && !needsTextSearch(image.result))
  ) {
    return {
      pick: image,
      alternate: image.alternate,
      ocr: null,
      matchedBy: "embedding",
      lowConfidenceMatch: isUnsureImageMatch(image.result),
    };
  }
  if (mode === "when-unsure" && hasCardMatch(image.result))
    options.onImageMatchBeforeText?.(image);
  if (
    mode === "every-scan" &&
    image.alternate === null &&
    image.textResult === undefined
  )
    routeEarlyWhenSure(image.orientation, image.result, image);
  const candidates: T[] = [image];
  if (
    image.alternate &&
    (image.alternate.textResult !== undefined ||
      !isScanOrientationDetermined(image, image.alternate))
  )
    candidates.push(image.alternate);
  const texts = await Promise.all(
    candidates.map(async (candidate) => {
      if (candidate.textResult !== undefined) {
        return candidate.textResult
          ? {
              ...candidate,
              result: candidate.textResult,
              ocr: candidate.textResult.ocr ?? null,
            }
          : null;
      }
      return candidate.embedding && options.readText
        ? (earlyTexts.get(candidate.orientation) ??
            options.readText(candidate))
        : null;
    }),
  );
  let bestIndex = 0;
  texts.forEach((text, index) => {
    if (
      isStrongerTextMatch(
        text ? { ...text.result, ocr: text.ocr ?? undefined } : null,
        texts[bestIndex]
          ? {
              ...texts[bestIndex]!.result,
              ocr: texts[bestIndex]!.ocr ?? undefined,
            }
          : null,
      )
    )
      bestIndex = index;
  });
  const text = texts[bestIndex];
  const ocr =
    text?.ocr ?? texts.find((candidate) => candidate?.ocr)?.ocr ?? null;
  const prefersText =
    !!text &&
    hasCardMatch(text.result) &&
    prefersTextMatch(image.result, ocr, text.result);
  const signalsDisagree =
    prefersText &&
    textPickDisagreesWithConfidentImageMatch(image.result, text?.result, ocr);
  const usesText = prefersText && (!signalsDisagree || !!ocr?.printingConfirmed);
  const textPickLooksUnlikeScan =
    usesText &&
    (text?.result.data?.[0]?.distance ?? 0) >= DISTANCE_THRESHOLD;
  const textAgreesWithImage =
    !!text &&
    hasCardMatch(text.result) &&
    text.result.data?.[0]?.cardId === image.result.data?.[0]?.cardId;
  const unsureImageMatchStands =
    !usesText && isUnsureImageMatch(image.result) && !textAgreesWithImage;
  return {
    pick: usesText ? text : image,
    alternate: image.alternate,
    ocr,
    matchedBy: usesText ? "ocr" : "embedding",
    lowConfidenceMatch:
      signalsDisagree ||
      textPickLooksUnlikeScan ||
      unsureImageMatchStands ||
      (usesText && !hasCardMatch(image.result)),
  };
}

export async function identifyScanWithConsensus<T>(
  take: () => Promise<T>,
  cardOf: (attempt: T) => PlayingCardWithDistance | null,
  matchesNeeded: number,
  noMatchReasonOf: (attempt: T) => string | null | undefined = () => null,
): Promise<ScanConsensusOutcome<T>> {
  const attempts: T[] = [];
  const limit = matchesNeeded <= 1 ? 1 : consensusAttemptLimit(matchesNeeded);
  for (let index = 0; index < limit; index++) {
    const attempt = await take();
    attempts.push(attempt);
    if (matchesNeeded <= 1) return { attempt, attempts, card: cardOf(attempt) };
    if (
      noMatchReasonOf(attempt) === "card_back" &&
      attempts.every((item) => !cardOf(item))
    )
      return { attempt, attempts, card: null };
    const agreed = pickConsensus(
      attempts.map((item) => ({ attempt: item, card: cardOf(item) })),
      matchesNeeded,
    );
    if (agreed) return { attempt: agreed.attempt, attempts, card: agreed.card };
  }
  return { attempt: attempts[attempts.length - 1], attempts, card: null };
}
