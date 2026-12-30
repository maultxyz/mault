import { buildMatchedScanRecord, resolveScanCard } from "./scan-card";
import { isCardFromOtherGame } from "./match-games";
import {
  isScanFillingLastRepackPack,
  resolveUnmatchedScanBin,
} from "./scan-routing";
import { pickListEntryCard } from "./pick-list";
import { hasDetectableStamp } from "./card-stamps";
import type { ScanRoutingDecision } from "./interfaces/scan-routing.interface";
import type { BinConfig } from "./interfaces/sort-bins.interface";
import type {
  MatchedScanPlan,
  MatchedScanPlanInput,
  ScanCardPlan,
  ScanCompletionPauseReason,
  ScanPlanContext,
  UnmatchedScanPlan,
  UnmatchedScanPlanInput,
} from "./interfaces/scan-plan.interface";

function storageBatchFields(
  binNumber: number | undefined,
  context: ScanPlanContext,
): { startsStorageBatch?: true } {
  return binNumber != null && context.startsStorageBatch?.(binNumber)
    ? { startsStorageBatch: true }
    : {};
}

function decisionForRoutedBin(
  planned: ScanRoutingDecision,
  routedBin: BinConfig,
): ScanRoutingDecision {
  return planned.action === "route" &&
    planned.bin?.binNumber === routedBin.binNumber
    ? planned
    : {
        action: "route",
        bin: routedBin,
        isLowMatch: false,
        routeReason: { kind: "earlyRoute" },
        pickListMatch: null,
        autoAssignTarget: null,
      };
}

export function earlyRouteBinOf(
  plans: MatchedScanPlan[],
  isYugiohEditionDetectionEnabled = false,
): BinConfig | null {
  const [first] = plans;
  if (!first || first.action !== "route" || !first.bin) return null;
  const bin = first.bin;
  const pickedName = first.pickListUpdate?.name ?? null;
  const everyPlanRoutesAlike = plans.every(
    (plan) =>
      plan.action === "route" &&
      plan.bin?.binNumber === bin.binNumber &&
      !plan.autoAssignTarget &&
      !hasDetectableStamp(plan.record.card, isYugiohEditionDetectionEnabled) &&
      (plan.pickListUpdate?.name ?? null) === pickedName,
  );
  return everyPlanRoutesAlike ? bin : null;
}

export function prepareMatchedScanPlan(
  input: MatchedScanPlanInput,
  context: ScanPlanContext,
  routedBin?: BinConfig,
): MatchedScanPlan {
  const {
    ruleCard,
    foilType,
    stamp,
    decision: planned,
  } = resolveScanCard(input, context);
  const decision = routedBin
    ? decisionForRoutedBin(planned, routedBin)
    : planned;
  const wasRoutedToAnotherBin =
    !!routedBin && planned.bin?.binNumber !== routedBin.binNumber;
  const record = buildMatchedScanRecord({
    scanId: input.scanId,
    scannedAt: input.scannedAt,
    card: input.card,
    binNumber: decision.bin?.binNumber,
    capturedImageUrl: input.capturedImageUrl,
    capturedBackImageUrl: input.capturedBackImageUrl,
    stamp: stamp ?? undefined,
    alternativeMatches: input.alternativeMatches,
    foilType,
    condition: input.condition,
    cardmarketCondition: input.cardmarketCondition ?? undefined,
    lowConfidenceMatch:
      input.lowConfidenceMatch ||
      wasRoutedToAnotherBin ||
      (decision.action === "route" && decision.isLowMatch),
    routeReason:
      decision.action === "route"
        ? (decision.routeReason ?? undefined)
        : undefined,
    vectorizedOn: input.vectorizedOn,
    diagnostics: input.diagnostics,
  });
  const match = decision.action === "route" ? decision.pickListMatch : null;
  const skipSaving =
    context.binSet?.skipSaving === true ||
    isCardFromOtherGame(input.card, input.gameKey);
  return {
    ...decision,
    kind: "matched",
    ruleCard,
    record,
    persistence: skipSaving
      ? {
          kind: "cards/sorted",
          record: {
            scanId: record.scanId,
            card: record.card,
            scannedAt: record.scannedAt,
            hasAlternatives: !!record.alternativeMatches?.length,
            vectorizedOn: record.vectorizedOn,
            deviceGuid: input.deviceGuid,
          },
        }
      : {
          kind: "cards",
          record: {
            ...record,
            ...storageBatchFields(record.binNumber, context),
            ...(match
              ? {
                  pickListUpdate: {
                    binGuid: match.bin.guid,
                    ...pickListEntryCard(match.entry),
                    delta: 1 as const,
                  },
                }
              : {}),
          },
        },
    binContent:
      record.binNumber == null
        ? null
        : {
            scanId: record.scanId,
            binNumber: record.binNumber,
            scannedAt: record.scannedAt,
            card: ruleCard,
            isFoil: record.isFoil,
            foilType: record.foilType,
            stamp: record.stamp,
            unsaved: skipSaving,
          },
    pickListUpdate: match
      ? {
          binGuid: match.bin.guid,
          binNumber: match.bin.binNumber,
          ...pickListEntryCard(match.entry),
          delta: 1,
        }
      : null,
  };
}

export function prepareUnmatchedScanPlan(
  input: UnmatchedScanPlanInput,
  context: ScanPlanContext,
): UnmatchedScanPlan {
  const decision = resolveUnmatchedScanBin(context);
  const record = {
    scanId: input.scanId,
    scannedAt: input.scannedAt,
    capturedImageUrl: input.capturedImageUrl,
    capturedBackImageUrl: input.capturedBackImageUrl,
    vectorizedOn: input.vectorizedOn,
    binNumber: decision.bin?.binNumber,
    diagnostics: input.diagnostics,
    embedding: input.embedding ?? undefined,
  };
  const skipSaving = context.binSet?.skipSaving === true;
  return {
    ...decision,
    kind: "unmatched",
    record,
    persistence: skipSaving
      ? { kind: "none" }
      : {
          kind: "unmatched",
          record: {
            ...record,
            ...storageBatchFields(record.binNumber, context),
          },
        },
    binContent:
      !skipSaving || record.binNumber == null
        ? null
        : {
            scanId: record.scanId,
            binNumber: record.binNumber,
            scannedAt: record.scannedAt,
            card: {},
            unsaved: true,
            capacityOnly: true,
          },
  };
}

export function scanCompletionPauseReason(
  plan: ScanCardPlan,
  context: ScanPlanContext,
): ScanCompletionPauseReason | null {
  if (plan.kind !== "matched" || plan.action !== "route") return null;
  const routeKind = plan.routeReason?.kind;
  if (routeKind === "orderSortNotOnList") return "order-sort-not-on-list";
  if (routeKind === "orderSortAllCopiesScanned") return "order-sort-all-copies-scanned";
  return plan.record.binNumber != null &&
    isScanFillingLastRepackPack(plan.record.binNumber, context)
    ? "all-packs-complete"
    : null;
}
