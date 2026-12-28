import type {
  BinConfigSaveInput,
  BinDrafts,
  BinSaveContext,
} from "@/lib/interfaces/bins";
import { emptyRuleGroup } from "@/lib/rule-groups";
import type { BinConfigFormValues } from "@/schemas/sort-bins.schema";
import {
  formatDecklist,
  getOverflowSources,
  parseDecklist,
  REPACK_UNIQUE_BY_PRINTING,
  type BinConfig,
  type BinRuleGroup,
} from "@magic-vault/shared";

export function binFormValuesFromConfig(config: BinConfig): BinConfigFormValues {
  return {
    isCatchAll: config.isCatchAll ?? false,
    isOverride: config.isOverride ?? false,
    overridePriority: config.overridePriority ?? null,
    repackPriority: config.isCatchAll ? null : (config.repackPriority ?? null),
    isDisabled: !config.isCatchAll && !!config.isDisabled,
    rules: config.rules.conditions.length > 0 ? config.rules : emptyRuleGroup(),
    maxCopies: config.maxCopies ?? null,
    maxCopiesBy: config.maxCopiesBy ?? REPACK_UNIQUE_BY_PRINTING,
    maxCards: config.maxCards ?? null,
    overflowBin: config.overflowBin ?? null,
    emptyIntoCollectionGuid: config.emptyIntoCollectionGuid ?? null,
    lowMatchPercent: config.isCatchAll ? (config.lowMatchPercent ?? null) : null,
    pickList:
      config.pickList && !config.isCatchAll
        ? {
            mode: config.pickList.mode,
            decklist: formatDecklist(config.pickList.entries),
          }
        : null,
  };
}

function sameRuleContent(a: BinRuleGroup, b: BinRuleGroup): boolean {
  if (a.conditions.length === 0 && b.conditions.length === 0) return true;
  return JSON.stringify(a) === JSON.stringify(b);
}

export function binFormValuesMatch(
  a: BinConfigFormValues,
  b: BinConfigFormValues,
): boolean {
  return (Object.keys(a) as (keyof BinConfigFormValues)[]).every((key) =>
    key === "rules"
      ? sameRuleContent(a.rules as BinRuleGroup, b.rules as BinRuleGroup)
      : JSON.stringify(a[key] ?? null) === JSON.stringify(b[key] ?? null),
  );
}

export function binSaveInputFromForm(
  config: BinConfig,
  values: BinConfigFormValues,
  { rulesLocked, autoAssignField, isClaimedOverflow }: BinSaveContext,
): BinConfigSaveInput {
  const keepsRole = !!config.isCatchAll === values.isCatchAll;
  if (rulesLocked) {
    return {
      binNumber: config.binNumber,
      rules: keepsRole ? config.rules : emptyRuleGroup(),
      isCatchAll: values.isCatchAll,
      isOverride: !values.isCatchAll && config.isOverride,
      overridePriority: keepsRole ? (config.overridePriority ?? null) : null,
      lowMatchPercent: values.isCatchAll ? values.lowMatchPercent : null,
      maxCopies: values.isCatchAll ? null : (config.maxCopies ?? null),
      maxCopiesBy: values.isCatchAll ? null : (config.maxCopiesBy ?? null),
      maxCards: values.maxCards,
      isDisabled: !values.isCatchAll && values.isDisabled,
      repackPriority: values.isCatchAll ? null : values.repackPriority,
      emptyIntoCollectionGuid: values.emptyIntoCollectionGuid,
    };
  }
  if (values.pickList && !values.isCatchAll) {
    return {
      binNumber: config.binNumber,
      rules: emptyRuleGroup(),
      isCatchAll: false,
      isOverride: false,
      overridePriority: null,
      lowMatchPercent: null,
      maxCopies: null,
      maxCopiesBy: null,
      maxCards: values.maxCards,
      overflowBin: null,
      isDisabled: values.isDisabled,
      emptyIntoCollectionGuid: values.emptyIntoCollectionGuid,
      pickList: {
        mode: values.pickList.mode,
        entries: parseDecklist(values.pickList.decklist),
      },
    };
  }
  const claimed = !values.isCatchAll && isClaimedOverflow;
  const isOverride = !values.isCatchAll && !claimed && values.isOverride;
  return {
    binNumber: config.binNumber,
    rules: claimed ? emptyRuleGroup() : (values.rules as BinRuleGroup),
    isCatchAll: values.isCatchAll,
    isOverride,
    overridePriority:
      values.isCatchAll || isOverride ? values.overridePriority : null,
    overflowBin: values.isDisabled ? null : values.overflowBin,
    lowMatchPercent: values.isCatchAll ? values.lowMatchPercent : null,
    maxCopies: values.isCatchAll || autoAssignField ? null : values.maxCopies,
    maxCopiesBy:
      values.isCatchAll || autoAssignField || values.maxCopies == null
        ? null
        : values.maxCopiesBy,
    maxCards: values.maxCards,
    isDisabled: !values.isCatchAll && values.isDisabled,
    emptyIntoCollectionGuid: values.emptyIntoCollectionGuid,
    pickList: null,
  };
}

function configWithDraft(
  config: BinConfig,
  draft: BinConfigFormValues,
): BinConfig {
  const isCatchAll = draft.isCatchAll;
  const usesPickList = !isCatchAll && draft.pickList != null;
  return {
    ...config,
    rules: usesPickList ? emptyRuleGroup() : (draft.rules as BinRuleGroup),
    isCatchAll,
    isOverride: !isCatchAll && !usesPickList && draft.isOverride,
    overridePriority: Number.isFinite(draft.overridePriority)
      ? draft.overridePriority
      : null,
    isDisabled: !isCatchAll && draft.isDisabled,
    maxCopies: isCatchAll ? null : draft.maxCopies,
    maxCopiesBy: isCatchAll ? null : draft.maxCopiesBy,
    maxCards: draft.maxCards,
    overflowBin: draft.isDisabled ? null : draft.overflowBin,
    emptyIntoCollectionGuid: draft.emptyIntoCollectionGuid,
    lowMatchPercent: isCatchAll ? draft.lowMatchPercent : null,
    pickList: usesPickList ? (config.pickList ?? null) : null,
  };
}

export function applyBinDrafts(
  configs: BinConfig[],
  drafts: BinDrafts,
): BinConfig[] {
  const draftedBinNumbers = Object.keys(drafts);
  if (draftedBinNumbers.length === 0) return configs;
  const draftCatchAllBin = configs.find(
    (config) => drafts[config.binNumber]?.isCatchAll,
  )?.binNumber;
  return configs.map((config) => {
    const draft = drafts[config.binNumber];
    if (draft) return configWithDraft(config, draft);
    return draftCatchAllBin != null && config.isCatchAll
      ? { ...config, isCatchAll: false }
      : config;
  });
}

export function isClaimedOverflowBin(
  configs: BinConfig[],
  binNumber: number,
): boolean {
  return getOverflowSources(configs, binNumber).length > 0;
}
