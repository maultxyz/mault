import {
  areAllChaosBinsFull,
  areAllRepackPacksComplete,
  countCopiesInBin,
  evaluateAlphabetBin,
  explainCardBin,
  evaluateChaosBin,
  evaluateRepackBin,
  evaluateScanOnlyBin,
  findAutoAssignTarget,
  findLowMatchCatchAll,
  getCatchAllBin,
  getRepackBinCards,
  getRepackPackBins,
  isRulesMode,
  resolveOverflowBin,
} from "./evaluate-bin";
import { resolveOrderSortCard } from "./order-sort";
import {
  evaluatePickListBin,
  findPickListEntry,
  isPickListBin,
  reservePickListBins,
} from "./pick-list";
import type {
  AutoAssignTarget,
  CardBinPlacement,
  CorrectedScanBinTarget,
  ScanRoutingCard,
  ScanRoutingContext,
  ScanRoutingDecision,
} from "./interfaces/scan-routing.interface";
import { withCollectionCopies } from "./scan-rule-fields";
import type { SourceCard } from "./interfaces/card.interface";
import type { ExplainedBin, ScanRouteReason } from "./interfaces/scan-route-reason.interface";
import type { BinConfig, BinSet } from "./interfaces/sort-bins.interface";

function routableConfigs(context: ScanRoutingContext): BinConfig[] {
  return isRulesMode(context.binSet ?? undefined)
    ? reservePickListBins(context.configs)
    : context.configs;
}

function repackCardsInBin(context: ScanRoutingContext, repackSet: BinSet) {
  return (bin: BinConfig): SourceCard[] =>
    getRepackBinCards(
      context.binContents,
      bin,
      repackSet,
      context.fieldDefinitions,
    );
}

export function applyAutoAssignTarget(
  configs: BinConfig[],
  target: AutoAssignTarget,
): BinConfig[] {
  return configs.map((config) =>
    config.binNumber === target.binNumber
      ? { ...config, rules: target.rules }
      : config,
  );
}

function withReason(
  bin: BinConfig | undefined,
  kind: ScanRouteReason["kind"],
): ExplainedBin {
  return { bin, reason: bin ? { kind } : null };
}

function explainOrderSortBin(
  card: ScanRoutingCard,
  context: ScanRoutingContext,
  configs: BinConfig[],
): ExplainedBin {
  const resolution = resolveOrderSortCard(
    card,
    context.binSet,
    configs,
    context.binContents,
  );
  if (resolution?.kind === "line") {
    return withReason(
      configs.find((config) => config.binNumber === resolution.binNumber),
      "orderSort",
    );
  }
  return withReason(
    getCatchAllBin(configs),
    resolution?.reason === "allCopiesScanned"
      ? "orderSortAllCopiesScanned"
      : resolution
        ? "orderSortNotOnList"
        : "noRuleMatched",
  );
}

function explainScanBin(
  card: ScanRoutingCard,
  context: ScanRoutingContext,
): ExplainedBin {
  const { binSet, fieldDefinitions } = context;
  const configs = routableConfigs(context);
  const isBinConfigFull = (bin: BinConfig) => context.isBinFull(bin.binNumber);
  const lowMatchBin = findLowMatchCatchAll(card, configs);
  if (lowMatchBin) {
    return withReason(
      isRulesMode(binSet ?? undefined)
        ? resolveOverflowBin(lowMatchBin, configs, isBinConfigFull)
        : lowMatchBin,
      "lowMatch",
    );
  }
  if (binSet?.scanOnly) {
    return withReason(evaluateScanOnlyBin(configs, binSet.scanOnlyBin), "scanOnly");
  }
  if (binSet?.isChaosMode) {
    return withReason(evaluateChaosBin(configs, isBinConfigFull), "chaos");
  }
  if (binSet?.isAlphabetMode) {
    return withReason(
      evaluateAlphabetBin(
        card,
        configs,
        binSet.alphabetPass,
        binSet.alphabetPrefix,
        binSet.alphabetIgnoredWords ?? [],
      ),
      "alphabet",
    );
  }
  if (binSet?.isOrderSortMode) {
    return explainOrderSortBin(card, context, configs);
  }
  if (binSet?.isRepackMode) {
    return withReason(
      evaluateRepackBin(
        card,
        configs,
        fieldDefinitions,
        binSet,
        repackCardsInBin(context, binSet),
        (bin) => context.binRoom(bin.binNumber),
      ),
      "repack",
    );
  }
  return explainCardBin(
    card,
    configs,
    fieldDefinitions,
    binSet?.autoAssignField
      ? undefined
      : (bin, copiesBy) =>
          countCopiesInBin(context.binContents, bin, card, fieldDefinitions, copiesBy),
    (bin) => context.countCardsInBin(bin.binNumber),
    isBinConfigFull,
  );
}

export function matchScanBin(
  card: ScanRoutingCard,
  context: ScanRoutingContext,
): BinConfig | undefined {
  return explainScanBin(card, context).bin;
}

export function areAllScanRepackPacksComplete(
  context: ScanRoutingContext,
): boolean {
  const { binSet } = context;
  return (
    !!binSet?.isRepackMode &&
    areAllRepackPacksComplete(
      routableConfigs(context),
      context.fieldDefinitions,
      binSet,
      repackCardsInBin(context, binSet),
      (bin) => context.binRoom(bin.binNumber),
    )
  );
}

export function isScanFillingLastRepackPack(
  binNumber: number,
  context: ScanRoutingContext,
): boolean {
  const { binSet } = context;
  return (
    !!binSet?.isRepackMode &&
    getRepackPackBins(routableConfigs(context), binSet).some(
      (bin) => bin.binNumber === binNumber,
    ) &&
    areAllScanRepackPacksComplete(context)
  );
}

export function resolveScanBin(
  card: ScanRoutingCard,
  context: ScanRoutingContext,
): ScanRoutingDecision {
  const { binSet } = context;
  const configs = routableConfigs(context);
  const lowMatchBin = findLowMatchCatchAll(card, configs);
  const pickListMatch =
    isRulesMode(binSet ?? undefined) && !lowMatchBin
      ? evaluatePickListBin(card, context.configs)
      : null;
  const autoAssignTarget =
    pickListMatch || binSet?.isRepackMode
      ? null
      : findAutoAssignTarget(
          card,
          configs,
          context.fieldDefinitions,
          binSet?.autoAssignField ?? null,
          context.createRuleId,
        );
  const { bin, reason: routeReason } = pickListMatch
    ? {
        bin: pickListMatch.bin,
        reason: { kind: "pickList" as const, pickListName: pickListMatch.entry.name },
      }
    : autoAssignTarget
      ? withReason(
          applyAutoAssignTarget(configs, autoAssignTarget).find(
            (config) => config.binNumber === autoAssignTarget.binNumber,
          ),
          "autoAssign",
        )
      : explainScanBin(card, context);

  const routesToCatchAllNormally = !!bin?.isCatchAll && !lowMatchBin;
  if (
    routesToCatchAllNormally &&
    binSet?.isChaosMode &&
    areAllChaosBinsFull(configs, (config) =>
      context.isBinFull(config.binNumber),
    )
  ) {
    return { action: "pause", reason: "all-chaos-bins-full", bin };
  }
  if (routesToCatchAllNormally && areAllScanRepackPacksComplete(context)) {
    return { action: "pause", reason: "all-packs-complete", bin };
  }
  if (bin && context.isBinFull(bin.binNumber)) {
    return { action: "pause", reason: "bin-full", bin };
  }
  return {
    action: "route",
    bin,
    isLowMatch: !!bin && lowMatchBin?.binNumber === bin.binNumber,
    routeReason,
    pickListMatch,
    autoAssignTarget,
  };
}

export function resolveUnmatchedScanBin(
  context: ScanRoutingContext,
): ScanRoutingDecision {
  const bin = context.configs.find(
    (candidate) => candidate.isCatchAll && !candidate.isDisabled,
  );
  if (bin && context.isBinFull(bin.binNumber))
    return { action: "pause", reason: "bin-full", bin };
  return {
    action: "route",
    bin,
    isLowMatch: false,
    routeReason: null,
    pickListMatch: null,
    autoAssignTarget: null,
  };
}

export function binNumberWhileInBin(
  placement: CardBinPlacement,
): number | undefined {
  return placement.isBinEmptied || placement.storageLocation
    ? undefined
    : (placement.binNumber ?? undefined);
}

export function canCorrectionChangeBin(
  placement: CardBinPlacement,
  binSet: BinSet | null | undefined,
): boolean {
  return (
    !placement.isBinEmptied &&
    !placement.storageLocation &&
    !binSet?.isChaosMode &&
    placement.routeReason?.kind !== "chaos"
  );
}

export function resolveCorrectedScanBin(
  correctedCard: ScanRoutingCard,
  currentBinNumber: number | null | undefined,
  context: ScanRoutingContext,
): CorrectedScanBinTarget {
  const card = context.collectionCopies
    ? withCollectionCopies(correctedCard, context.collectionCopies(correctedCard))
    : correctedCard;
  const { binSet } = context;
  const pickListMatch =
    isRulesMode(binSet ?? undefined) &&
    !findLowMatchCatchAll(card, context.configs)
      ? evaluatePickListBin(card.name, context.configs)
      : null;
  if (pickListMatch) {
    return {
      bin: pickListMatch.bin,
      pickListName:
        pickListMatch.bin.binNumber === currentBinNumber
          ? undefined
          : pickListMatch.entry.name,
      autoAssignTarget: null,
    };
  }
  const configs = routableConfigs(context);
  const autoAssignTarget = binSet?.isRepackMode
    ? null
    : findAutoAssignTarget(
        card,
        configs,
        context.fieldDefinitions,
        binSet?.autoAssignField ?? null,
        context.createRuleId,
      );
  if (autoAssignTarget) {
    return {
      bin: applyAutoAssignTarget(configs, autoAssignTarget).find(
        (config) => config.binNumber === autoAssignTarget.binNumber,
      ),
      autoAssignTarget,
    };
  }
  return { bin: matchScanBin(card, context), autoAssignTarget: null };
}

export function pickListNameInBin(
  cardName: string | undefined,
  binNumber: number | null | undefined,
  configs: BinConfig[],
): string | undefined {
  if (!cardName || binNumber == null) return undefined;
  const bin = configs.find(
    (config) => config.binNumber === binNumber && isPickListBin(config),
  );
  return bin?.pickList
    ? findPickListEntry(cardName, bin.pickList)?.name
    : undefined;
}

export function releasedPickListNameAfterCorrection(
  previousCardName: string | undefined,
  currentBinNumber: number | null | undefined,
  target: CorrectedScanBinTarget,
  configs: BinConfig[],
): string | undefined {
  const releasedName = pickListNameInBin(
    previousCardName,
    currentBinNumber,
    configs,
  );
  return target.bin?.binNumber !== currentBinNumber &&
    releasedName !== target.pickListName
    ? releasedName
    : undefined;
}
