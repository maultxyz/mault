import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  RenameSetInput,
  AlphabetConfig,
  BinConfigSaveInput,
  BinConfigsContextValue,
  BinDrafts,
  BinModeDraft,
  ChaosConfig,
  PresetsMutationOptions,
  GameSortBinAssignment,
} from "@/lib/interfaces/bins";
import {
  alphabetIgnoredWordsFromText,
  alphabetIgnoredWordsText,
  type AlphabetStep,
  BinConfig,
  BinSet,
  computeBinCount,
  mergePickListEntries,
  type DefaultBinInit,
  type EmptyAllBinsOptions,
  type EmptyBinOptions,
  type OrderSortConfig,
  type OrderSortSaveResult,
  type RepackConfigPatch,
  SCAN_ONLY_DEFAULT_BIN,
  type Result,
  type ScanOnlyConfig,
  presetMatchGameKeys,
  presetMatchedGameOptions,
  withBinCopyLimitsAsRules,
  withBinCopyRuleFields,
  withCollectionCopyRuleFields,
  withCardLanguageRuleField,
  gameSortBinRules,
  gameSortMatchGameKeys,
  rememberBinsEmptiedLocally,
  withBinsEmptiedLocally,
  withCollectorNumberRuleFieldWhenReleased,
  withScanRuleFields,
  withoutRuleFieldDeprecation,
} from "@magic-vault/shared";

import {
  activateSet as activateSetAction,
  binsQueryOptions,
  createSet as createSetAction,
  deleteSet as deleteSetAction,
  emptyAllBins as emptyAllBinsAction,
  emptyBin as emptyBinAction,
  renameSet as renameSetAction,
  resetAutoAssign as resetAutoAssignAction,
  saveBinConfig as saveBinConfigAction,
  saveSet as saveSetAction,
  setAutoAssignField as setAutoAssignFieldAction,
  setAlphabetConfig as setAlphabetConfigAction,
  setChaosMode as setChaosModeAction,
  setOrderSortConfig as setOrderSortConfigAction,
  setRepackConfig as setRepackConfigAction,
  setScanOnly as setScanOnlyAction,
  setSkipSaving as setSkipSavingAction,
  setMatchGames as setMatchGamesAction,
  setResortMode as setResortModeAction,
  setFillStorageLocations as setFillStorageLocationsAction,
} from "@/features/bins/api/sort-bins";
import { useModuleCount } from "@/features/calibration/api/use-module-count";
import { useCollections } from "@/features/collections/api/use-collections";
import { useOrg } from "@/features/companies/api/use-organization";
import { collectionCardsKeys } from "@/features/collections/api/collection-cards";
import { storageLocationKeys } from "@/features/storage/api/storage-locations";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { presetWorkflowsQueryKey } from "@/features/bins/api/preset-workflows";
import {
  gameLanguagesQueryOptions,
  gamesQueryOptions,
} from "@/features/games/api/games";
import { EMPTY_LANGUAGES } from "@/lib/constants/languages";
import { emptyRuleGroup } from "@/lib/rule-groups";
import { applyBinDrafts } from "@/features/bins/lib/bin-drafts";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BIN_COPY_RULES_FLAG,
  CARD_LANGUAGE_RULES_FLAG,
  COLLECTION_COPY_RULES_FLAG,
  COLLECTOR_NUMBER_RULES_FLAG,
  NO_BINS_EMPTIED_LOCALLY,
  DEPRECATED_RULE_FIELDS_FLAG,
  SORTING_RULES_BUILDER_FLAG,
} from "@/lib/constants/bins";
import type { BinConfigFormValues } from "@/schemas/sort-bins.schema";
import {
  changedGameSortBinAssignments,
  gameSortCatchAllBinNumber,
} from "@/features/bins/lib/game-sort-bins";
import { useStationToast } from "@/features/scanner/api/use-station-toast";

function createEmptyConfig(binNumber: number): BinConfig {
  return {
    guid: crypto.randomUUID(),
    binNumber,
    rules: emptyRuleGroup(),
  };
}

function configsFromSet(
  set: BinSet | undefined,
  binCount: number,
): BinConfig[] {
  const filled: BinConfig[] = [];
  for (let i = 1; i <= binCount; i++) {
    const existing = set?.bins.find((c) => c.binNumber === i);
    filled.push(existing ?? createEmptyConfig(i));
  }
  return filled;
}

function matchesGame(set: BinSet, gameGuid: string | undefined): boolean {
  return (set.game?.guid ?? undefined) === gameGuid;
}

const BinConfigsContext = createContext<BinConfigsContextValue | null>(null);

export function BinConfigsProvider({
  children,
  editingPresetGuid,
}: {
  children: React.ReactNode;
  editingPresetGuid?: string | null;
}) {
  const { t } = useTranslation("bins");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const { activeCollection } = useCollections();
  const { t: tCommon } = useTranslation("common");
  const toast = useStationToast();
  const moduleCount = useModuleCount();
  const [selectedBin, setSelectedBinState] = useState(1);
  const [isBinFormDirty, setBinFormDirty] = useState(false);
  const [pendingBinNumber, setPendingBinNumber] = useState<number | null>(null);
  const usesRuleBuilder = useFeatureFlag(SORTING_RULES_BUILDER_FLAG);
  const usesCollectionCopyRules = useFeatureFlag(COLLECTION_COPY_RULES_FLAG);
  const usesBinCopyRules = useFeatureFlag(BIN_COPY_RULES_FLAG);
  const usesCollectorNumberRules = useFeatureFlag(COLLECTOR_NUMBER_RULES_FLAG);
  const usesCardLanguageRules = useFeatureFlag(CARD_LANGUAGE_RULES_FLAG);
  const usesDeprecatedRuleFields = useFeatureFlag(DEPRECATED_RULE_FIELDS_FLAG);
  const isMobile = useIsMobile();
  const keepsBinDrafts = usesRuleBuilder && !isMobile;
  const [binDrafts, setBinDrafts] = useState<BinDrafts>({});

  const presetsMutationHandlers = (
    failedKey: string,
    { showServerMessage = false, onApplied }: PresetsMutationOptions = {},
  ) => ({
    onSuccess: (result: Result<BinSet[]>) => {
      if (result.success && result.data) {
        onApplied?.();
        queryClient.setQueryData(binsQueryOptions.queryKey, result.data);
        return;
      }
      toast.error(
        showServerMessage && result.message ? result.message : t(failedKey),
      );
    },
    onError: () => toast.error(t(failedKey)),
  });

  const resetSelectedBin = () => {
    setSelectedBinState(1);
    setPendingBinNumber(null);
  };

  const { data: allSets = [] } = useQuery({
    ...binsQueryOptions,
    enabled: !!activeOrg,
  });

  const targetCollection = activeCollection;

  const activeGameGuid = targetCollection?.game?.guid;
  const gameKey = targetCollection?.game?.key ?? null;
  const fieldDefinitions = useMemo(
    () => targetCollection?.game?.fieldDefinitions ?? [],
    [targetCollection?.game?.fieldDefinitions],
  );
  const foilTypes = targetCollection?.game?.foilTypes;
  const apiDocsUrl = targetCollection?.game?.apiDocsUrl ?? null;
  const hasGame = !!targetCollection?.game;
  const hasCollection = !!targetCollection;
  const sortsByGame = targetCollection?.sortsByGame === true;
  const matchesAllLanguages = targetCollection?.matchAllLanguages === true;

  const sets = useMemo(
    () => allSets.filter((s) => matchesGame(s, activeGameGuid)),
    [allSets, activeGameGuid],
  );

  const selectedSet = useMemo(
    () =>
      (editingPresetGuid &&
        sets.find((s) => s.guid === editingPresetGuid)) ||
      sets.find((s) => s.isActive) ||
      sets[0],
    [sets, editingPresetGuid],
  );

  const { data: allGames = [] } = useQuery(gamesQueryOptions);
  const { data: gameLanguages = EMPTY_LANGUAGES } = useQuery({
    ...gameLanguagesQueryOptions(activeGameGuid),
    enabled: !!activeGameGuid && usesCardLanguageRules,
  });
  const matchedGameOptions = useMemo(
    () => presetMatchedGameOptions(selectedSet, allGames),
    [selectedSet, allGames],
  );
  const ruleFieldDefinitions = useMemo(() => {
    const labels = {
      foil: t("scanRuleFields.foil"),
      foilType: t("scanRuleFields.foilType"),
      matchPercent: t("scanRuleFields.matchPercent"),
      marketValueUsd: t("scanRuleFields.marketValueUsd"),
      marketValueEur: t("scanRuleFields.marketValueEur"),
      collectorNumber: t("scanRuleFields.collectorNumber"),
      foilOption: t("scanRuleFields.foilOption"),
      nonFoilOption: t("scanRuleFields.nonFoilOption"),
      game: t("scanRuleFields.game"),
      stamp: t("scanRuleFields.stamp"),
      language: t("scanRuleFields.language"),
      collectionPrintingCopies: t("scanRuleFields.collectionPrintingCopies"),
      collectionNameCopies: t("scanRuleFields.collectionNameCopies"),
    };
    const scanRuleFields = withCollectorNumberRuleFieldWhenReleased(
      withScanRuleFields(
        usesDeprecatedRuleFields
          ? fieldDefinitions
          : withoutRuleFieldDeprecation(fieldDefinitions),
        foilTypes ?? [],
        gameKey,
        labels,
        matchedGameOptions,
      ),
      gameKey,
      usesCollectorNumberRules,
    );
    const languageRuleFields =
      usesCardLanguageRules && gameKey
        ? withCardLanguageRuleField(scanRuleFields, {
            gameLanguages,
            label: labels.language,
            unavailableReason: matchesAllLanguages
              ? undefined
              : t("ruleBuilder.languageNeedsEveryLanguage"),
          })
        : scanRuleFields;
    const copyRuleFields = usesCollectionCopyRules
      ? withCollectionCopyRuleFields(languageRuleFields, labels)
      : languageRuleFields;
    return usesBinCopyRules
      ? withBinCopyRuleFields(copyRuleFields, {
          printing: t("scanRuleFields.binPrintingCopies"),
          name: t("scanRuleFields.binNameCopies"),
          field: (field) => t("scanRuleFields.binFieldCopies", { field }),
          copies: t("scanRuleFields.binCopies"),
          samePrinting: t("scanRuleFields.binCopiesSamePrinting"),
          sameName: t("scanRuleFields.binCopiesSameName"),
          sameField: (field) => t("scanRuleFields.binCopiesSameField", { field }),
        })
      : copyRuleFields;
  }, [
    usesBinCopyRules,
    fieldDefinitions,
    foilTypes,
    gameKey,
    gameLanguages,
    matchedGameOptions,
    matchesAllLanguages,
    usesCardLanguageRules,
    usesCollectionCopyRules,
    usesCollectorNumberRules,
    usesDeprecatedRuleFields,
    t,
  ]);

  const [binsEmptiedLocallyAt, setBinsEmptiedLocallyAt] = useState(
    NO_BINS_EMPTIED_LOCALLY,
  );
  const rememberBinsEmptiedHere = useCallback(
    (binNumbers: number[], emptiedAt: number) =>
      setBinsEmptiedLocallyAt((current) =>
        rememberBinsEmptiedLocally(current, binNumbers, emptiedAt),
      ),
    [],
  );

  const configs = useMemo(() => {
    const savedConfigs = configsFromSet(selectedSet, computeBinCount(moduleCount));
    return withBinsEmptiedLocally(
      usesBinCopyRules && !selectedSet?.autoAssignField
        ? withBinCopyLimitsAsRules(savedConfigs)
        : savedConfigs,
      binsEmptiedLocallyAt,
    );
  }, [selectedSet, moduleCount, binsEmptiedLocallyAt, usesBinCopyRules]);

  const draftConfigs = useMemo(
    () => applyBinDrafts(configs, binDrafts),
    [configs, binDrafts],
  );

  const hasCatchAll = useMemo(
    () => draftConfigs.some((c) => c.isCatchAll),
    [draftConfigs],
  );

  const setBinDraft = useCallback(
    (binNumber: number, values: BinConfigFormValues | null) =>
      setBinDrafts((current) => {
        if (!values) {
          if (!(binNumber in current)) return current;
          const { [binNumber]: _removed, ...rest } = current;
          return rest;
        }
        return { ...current, [binNumber]: values };
      }),
    [],
  );

  const clearBinDrafts = useCallback(() => setBinDrafts({}), []);

  const selectedConfig =
    configs.find((c) => c.binNumber === selectedBin) ?? configs[0];

  const [modeDraft, setModeDraft] = useState<BinModeDraft | null>(null);
  const [isSavingMode, setIsSavingMode] = useState(false);

  useEffect(() => {
    setModeDraft(null);
    setBinDrafts({});
  }, [selectedSet?.guid]);

  const modeBaseline: BinModeDraft = {
    autoAssignField: selectedSet?.autoAssignField ?? null,
    scanOnly: selectedSet?.scanOnly ?? false,
    scanOnlyMatchedBin: selectedSet?.scanOnly
      ? (selectedSet.scanOnlyBin ??
        configs.find((c) => c.isCatchAll)?.binNumber ??
        null)
      : null,
    scanOnlyUnmatchedBin: selectedSet?.scanOnly
      ? (configs.find((c) => c.isCatchAll)?.binNumber ?? null)
      : null,
    isRepackMode: selectedSet?.isRepackMode ?? false,
    isAlphabetMode: selectedSet?.isAlphabetMode ?? false,
    alphabetIgnoredWordsText: alphabetIgnoredWordsText(
      selectedSet?.alphabetIgnoredWords ?? [],
    ),
    isChaosMode: selectedSet?.isChaosMode ?? false,
    chaosBinSize: selectedSet?.chaosBinSize ?? null,
    isOrderSortMode: selectedSet?.isOrderSortMode ?? false,
    skipSaving: selectedSet?.skipSaving ?? false,
    isResortMode: selectedSet?.isResortMode ?? false,
    matchGameKeys: presetMatchGameKeys(selectedSet),
    fillStorageLocationGuids: selectedSet?.fillStorageLocationGuids ?? [],
  };
  const effectiveMode = modeDraft ?? modeBaseline;
  const draftAlphabetIgnoredWords = alphabetIgnoredWordsFromText(
    effectiveMode.alphabetIgnoredWordsText,
  );
  const alphabetIgnoredWordsChanged =
    draftAlphabetIgnoredWords.join("\n") !==
    (selectedSet?.alphabetIgnoredWords ?? []).join("\n");
  const isModeDirty =
    modeDraft !== null &&
    (modeDraft.autoAssignField !== modeBaseline.autoAssignField ||
      modeDraft.scanOnly !== modeBaseline.scanOnly ||
      modeDraft.scanOnlyMatchedBin !== modeBaseline.scanOnlyMatchedBin ||
      modeDraft.scanOnlyUnmatchedBin !== modeBaseline.scanOnlyUnmatchedBin ||
      modeDraft.isRepackMode !== modeBaseline.isRepackMode ||
      modeDraft.isAlphabetMode !== modeBaseline.isAlphabetMode ||
      (modeDraft.isAlphabetMode && alphabetIgnoredWordsChanged) ||
      modeDraft.isChaosMode !== modeBaseline.isChaosMode ||
      modeDraft.chaosBinSize !== modeBaseline.chaosBinSize ||
      modeDraft.isOrderSortMode !== modeBaseline.isOrderSortMode ||
      modeDraft.skipSaving !== modeBaseline.skipSaving ||
      modeDraft.isResortMode !== modeBaseline.isResortMode ||
      modeDraft.matchGameKeys.join() !== modeBaseline.matchGameKeys.join() ||
      modeDraft.fillStorageLocationGuids.join() !==
        modeBaseline.fillStorageLocationGuids.join());

  const saveBinMutation = useMutation({
    mutationFn: saveBinConfigAction,
    onMutate: async (variables) => {
      const {
        binNumber,
        rules,
        isCatchAll,
        isOverride,
        overridePriority,
        lowMatchPercent,
        maxCopies,
        maxCopiesBy,
        maxCards,
        overflowBin,
        isDisabled,
        pickList,
        repackPriority,
        emptyIntoCollectionGuid,
      } = variables;
      await queryClient.cancelQueries({ queryKey: binsQueryOptions.queryKey });
      const previous = queryClient.getQueryData<BinSet[]>(binsQueryOptions.queryKey);
      queryClient.setQueryData<BinSet[]>(binsQueryOptions.queryKey, (old = []) =>
        old.map((set) => {
          if (set.guid !== variables.presetGuid) return set;
          const idx = set.bins.findIndex((b) => b.binNumber === binNumber);
          const previousPickList = idx >= 0 ? set.bins[idx].pickList : null;
          const nextPickList = isCatchAll
            ? null
            : pickList === undefined
              ? (previousPickList ?? null)
              : pickList && {
                  mode: pickList.mode,
                  entries: mergePickListEntries(
                    pickList.entries,
                    previousPickList?.entries ?? [],
                  ),
                };
          const updated: BinConfig = {
            guid: idx >= 0 ? set.bins[idx].guid : crypto.randomUUID(),
            binNumber,
            rules: rules!,
            isCatchAll,
            isOverride,
            overridePriority:
              isCatchAll || isOverride ? (overridePriority ?? null) : null,
            lowMatchPercent: isCatchAll ? (lowMatchPercent ?? null) : null,
            maxCopies: isCatchAll ? null : (maxCopies ?? null),
            maxCopiesBy:
              isCatchAll || maxCopies == null ? null : (maxCopiesBy ?? null),
            maxCards:
              maxCards === undefined
                ? idx >= 0
                  ? (set.bins[idx].maxCards ?? null)
                  : null
                : maxCards,
            overflowBin:
              overflowBin === undefined
                ? idx >= 0
                  ? (set.bins[idx].overflowBin ?? null)
                  : null
                : overflowBin,
            isDisabled:
              !isCatchAll &&
              (isDisabled ?? (idx >= 0 ? set.bins[idx].isDisabled : false)) ===
                true,
            pickList: nextPickList,
            repackPriority: isCatchAll
              ? null
              : repackPriority === undefined
                ? idx >= 0
                  ? (set.bins[idx].repackPriority ?? null)
                  : null
                : repackPriority,
            lastEmptiedAt: idx >= 0 ? set.bins[idx].lastEmptiedAt : null,
            emptyIntoCollectionGuid:
              emptyIntoCollectionGuid === undefined
                ? idx >= 0
                  ? (set.bins[idx].emptyIntoCollectionGuid ?? null)
                  : null
                : emptyIntoCollectionGuid,
          };
          const bins =
            idx >= 0
              ? set.bins.map((b, i) => (i === idx ? updated : b))
              : [...set.bins, updated];
          return {
            ...set,
            bins: isCatchAll
              ? bins.map((b) =>
                  b.binNumber !== binNumber && b.isCatchAll
                    ? { ...b, isCatchAll: false }
                    : b,
                )
              : bins,
          };
        }),
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous)
        queryClient.setQueryData(binsQueryOptions.queryKey, context.previous);
      toast.error(t("useBinConfigs.toasts.saveBinFailed"));
    },
    onSuccess: (result, variables) => {
      if (!result.success) {
        queryClient.invalidateQueries({ queryKey: binsQueryOptions.queryKey });
        return;
      }
      if (result.data) {
        const confirmedBins = result.data;
        queryClient.setQueryData<BinSet[]>(binsQueryOptions.queryKey, (old = []) =>
          old.map((set) =>
            set.guid === variables.presetGuid
              ? { ...set, bins: confirmedBins }
              : set,
          ),
        );
      }
    },
  });

  const activateSetMutation = useMutation({
    mutationFn: activateSetAction,
    ...presetsMutationHandlers("useBinConfigs.toasts.activateSetFailed", {
      onApplied: () => {
        resetSelectedBin();
        void queryClient.invalidateQueries({
          queryKey: presetWorkflowsQueryKey,
        });
      },
    }),
  });

  const createSetMutation = useMutation({
    mutationFn: ({
      name,
      initialBins,
    }: {
      name: string;
      initialBins?: DefaultBinInit[];
    }) => createSetAction(name, initialBins, activeGameGuid),
    ...presetsMutationHandlers("useBinConfigs.toasts.createSetFailed", {
      onApplied: () => {
        resetSelectedBin();
        void queryClient.invalidateQueries({
          queryKey: presetWorkflowsQueryKey,
        });
      },
    }),
  });

  const saveSetMutation = useMutation({
    mutationFn: (name: string) => saveSetAction(name, activeGameGuid),
    ...presetsMutationHandlers("useBinConfigs.toasts.saveSetFailed"),
  });

  const renameSetMutation = useMutation({
    mutationFn: ({ guid, name, description }: RenameSetInput) =>
      renameSetAction(guid, name, description),
    ...presetsMutationHandlers("useBinConfigs.toasts.renameSetFailed"),
  });

  const deleteSetMutation = useMutation({
    mutationFn: deleteSetAction,
    ...presetsMutationHandlers("useBinConfigs.toasts.deleteSetFailed", {
      onApplied: resetSelectedBin,
    }),
  });

  const setAutoAssignFieldMutation = useMutation({
    mutationFn: ({ guid, field }: { guid: string; field: string | null }) =>
      setAutoAssignFieldAction(guid, field),
    ...presetsMutationHandlers("useBinConfigs.toasts.autoAssignFailed"),
  });

  const resetAutoAssignMutation = useMutation({
    mutationFn: resetAutoAssignAction,
    ...presetsMutationHandlers("useBinConfigs.toasts.autoAssignResetFailed"),
  });

  const emptyBinMutation = useMutation({
    mutationFn: ({
      binNumber,
      options,
    }: {
      binNumber: number;
      options?: EmptyBinOptions;
      emptiedAt: number;
    }) =>
      emptyBinAction(binNumber, activeGameGuid, {
        collectionGuid: targetCollection?.guid,
        ...options,
      }),
    onSuccess: (result, { binNumber, emptiedAt }) => {
      if (!result.success) {
        toast.error(result.message ?? t("useBinConfigs.toasts.emptyBinFailed"));
        return;
      }
      rememberBinsEmptiedHere([binNumber], emptiedAt);
      if (result.movedToCollectionCount) {
        toast.success(
          t("useBinConfigs.toasts.cardsMovedToCollection", {
            count: result.movedToCollectionCount,
          }),
        );
        void queryClient.invalidateQueries({ queryKey: ["collections"] });
      }
      if (result.assignedCount) {
        toast.success(
          t("useBinConfigs.toasts.cardsStored", {
            count: result.assignedCount,
          }),
        );
        void queryClient.invalidateQueries({
          queryKey: storageLocationKeys.root(),
        });
      }
      void queryClient.invalidateQueries({
        queryKey: collectionCardsKeys.root(),
      });
      if (result.data) {
        const confirmedBins = result.data;
        const nextClaim = confirmedBins.find(
          (bin) => bin.binNumber === binNumber,
        )?.claimedStorageLocation;
        if (result.storedLocationGuid && nextClaim) {
          toast.info(
            t("useBinConfigs.toasts.nextFillLocation", {
              bin: binNumber,
              location: nextClaim.name,
            }),
          );
        }
        queryClient.setQueryData<BinSet[]>(binsQueryOptions.queryKey, (old = []) =>
          old.map((set) =>
            set.isActive && matchesGame(set, activeGameGuid)
              ? { ...set, bins: confirmedBins }
              : set,
          ),
        );
        void queryClient.invalidateQueries({
          queryKey: binsQueryOptions.queryKey,
        });
      }
    },
    onError: () => toast.error(t("useBinConfigs.toasts.emptyBinFailed")),
  });

  const emptyAllBinsMutation = useMutation({
    mutationFn: ({
      binNumbers,
      options,
    }: {
      binNumbers: number[];
      options?: EmptyAllBinsOptions;
      emptiedAt: number;
    }) =>
      emptyAllBinsAction(binNumbers, activeGameGuid, {
        collectionGuid: targetCollection?.guid,
        ...options,
      }),
    onSuccess: (result, { binNumbers, emptiedAt }) => {
      if (result.success) rememberBinsEmptiedHere(binNumbers, emptiedAt);
      if (result.success && result.data) {
        queryClient.setQueryData(binsQueryOptions.queryKey, result.data);
        if (result.assignedCount) {
          toast.success(
            t("useBinConfigs.toasts.cardsStored", {
              count: result.assignedCount,
            }),
          );
          void queryClient.invalidateQueries({
            queryKey: storageLocationKeys.root(),
          });
        }
        void queryClient.invalidateQueries({
          queryKey: collectionCardsKeys.root(),
        });
      } else {
        toast.error(
          result.message ?? t("useBinConfigs.toasts.emptyAllBinsFailed"),
        );
      }
    },
    onError: () => toast.error(t("useBinConfigs.toasts.emptyAllBinsFailed")),
  });

  const setScanOnlyMutation = useMutation({
    mutationFn: ({ guid, config }: { guid: string; config: ScanOnlyConfig }) =>
      setScanOnlyAction(guid, config),
    ...presetsMutationHandlers("useBinConfigs.toasts.scanOnlyFailed"),
  });

  const setRepackConfigMutation = useMutation({
    mutationFn: ({
      guid,
      config,
    }: {
      guid: string;
      config: RepackConfigPatch;
    }) => setRepackConfigAction(guid, config),
    ...presetsMutationHandlers("useBinConfigs.toasts.repackFailed", {
      showServerMessage: true,
    }),
  });

  const setChaosModeMutation = useMutation({
    mutationFn: ({ guid, config }: { guid: string; config: ChaosConfig }) =>
      setChaosModeAction(guid, config),
    ...presetsMutationHandlers("useBinConfigs.toasts.chaosFailed", {
      showServerMessage: true,
    }),
  });

  const setSkipSavingMutation = useMutation({
    mutationFn: ({ guid, skipSaving }: { guid: string; skipSaving: boolean }) =>
      setSkipSavingAction(guid, skipSaving),
    ...presetsMutationHandlers("useBinConfigs.toasts.skipSavingFailed", {
      showServerMessage: true,
    }),
  });

  const setMatchGamesMutation = useMutation({
    mutationFn: ({ guid, gameKeys }: { guid: string; gameKeys: string[] }) =>
      setMatchGamesAction(guid, gameKeys),
    ...presetsMutationHandlers("useBinConfigs.toasts.matchGamesFailed", {
      showServerMessage: true,
    }),
  });

  const setResortModeMutation = useMutation({
    mutationFn: ({
      guid,
      isResortMode,
    }: {
      guid: string;
      isResortMode: boolean;
    }) => setResortModeAction(guid, isResortMode),
    ...presetsMutationHandlers("useBinConfigs.toasts.resortModeFailed", {
      showServerMessage: true,
    }),
  });

  const setFillStorageLocationsMutation = useMutation({
    mutationFn: ({
      guid,
      storageLocationGuids,
    }: {
      guid: string;
      storageLocationGuids: string[];
    }) => setFillStorageLocationsAction(guid, storageLocationGuids),
    ...presetsMutationHandlers("useBinConfigs.toasts.fillLocationsFailed", {
      showServerMessage: true,
    }),
  });

  const setAlphabetConfigMutation = useMutation({
    mutationFn: ({ guid, config }: { guid: string; config: AlphabetConfig }) =>
      setAlphabetConfigAction(guid, config),
    ...presetsMutationHandlers("useBinConfigs.toasts.alphabetFailed"),
  });

  const setOrderSortConfigMutation = useMutation({
    mutationFn: ({ guid, config }: { guid: string; config: OrderSortConfig }) =>
      setOrderSortConfigAction(guid, config),
    onSuccess: (result: OrderSortSaveResult) => {
      if (result.success && result.data) {
        queryClient.setQueryData(binsQueryOptions.queryKey, result.data);
        return;
      }
      toast.error(
        t(
          result.errorCode
            ? `useBinConfigs.toasts.orderSortErrors.${result.errorCode}`
            : "useBinConfigs.toasts.orderSortFailed",
        ),
      );
    },
    onError: () => toast.error(t("useBinConfigs.toasts.orderSortFailed")),
  });

  const isPending = saveBinMutation.isPending;
  const isActivating = activateSetMutation.isPending;
  const isPresetMutating =
    activateSetMutation.isPending ||
    createSetMutation.isPending ||
    saveSetMutation.isPending ||
    renameSetMutation.isPending ||
    deleteSetMutation.isPending ||
    setAutoAssignFieldMutation.isPending ||
    resetAutoAssignMutation.isPending ||
    setScanOnlyMutation.isPending ||
    setRepackConfigMutation.isPending ||
    setAlphabetConfigMutation.isPending ||
    setOrderSortConfigMutation.isPending ||
    setChaosModeMutation.isPending ||
    setSkipSavingMutation.isPending ||
    setMatchGamesMutation.isPending ||
    setResortModeMutation.isPending ||
    setFillStorageLocationsMutation.isPending;

  const save = useCallback(
    (input: BinConfigSaveInput) => {
      saveBinMutation.mutate({
        ...input,
        gameGuid: activeGameGuid,
        presetGuid: selectedSet?.guid,
      });
    },
    [saveBinMutation, activeGameGuid, selectedSet?.guid],
  );

  const saveAsync = useCallback(
    async (input: BinConfigSaveInput) => {
      const result = await saveBinMutation
        .mutateAsync({
          ...input,
          gameGuid: activeGameGuid,
          presetGuid: selectedSet?.guid,
        })
        .catch(() => null);
      return !!result?.success;
    },
    [saveBinMutation, activeGameGuid, selectedSet?.guid],
  );

  const emptyBin = useCallback(
    async (binNumber: number, options?: EmptyBinOptions) => {
      const result = await emptyBinMutation.mutateAsync({
        binNumber,
        options,
        emptiedAt: Date.now(),
      });
      return result.success;
    },
    [emptyBinMutation],
  );

  const emptyAllBins = useCallback(
    async (binNumbers: number[], options?: EmptyAllBinsOptions) => {
      const result = await emptyAllBinsMutation.mutateAsync({
        binNumbers,
        options,
        emptiedAt: Date.now(),
      });
      return result.success;
    },
    [emptyAllBinsMutation],
  );

  const activateSetFn = useCallback(
    async (guid: string) => {
      const result = await activateSetMutation.mutateAsync(guid);
      return result.success;
    },
    [activateSetMutation],
  );

  const createSetFn = useCallback(
    async (name: string) => {
      await createSetMutation.mutateAsync({ name });
    },
    [createSetMutation],
  );

  const importSetFn = useCallback(
    async (name: string, initialBins: DefaultBinInit[]) => {
      const result = await createSetMutation.mutateAsync({ name, initialBins });
      return result.success;
    },
    [createSetMutation],
  );

  const saveSetFn = useCallback(
    async (name: string) => {
      await saveSetMutation.mutateAsync(name);
    },
    [saveSetMutation],
  );

  const renameSetFn = useCallback(
    async (guid: string, name: string, description: string) => {
      await renameSetMutation.mutateAsync({ guid, name, description });
    },
    [renameSetMutation],
  );

  const deleteSetFn = useCallback(
    async (guid: string) => {
      await deleteSetMutation.mutateAsync(guid);
    },
    [deleteSetMutation],
  );

  const setAutoAssignFieldFn = useCallback(
    async (field: string | null) => {
      if (!selectedSet) return;
      await setAutoAssignFieldMutation.mutateAsync({
        guid: selectedSet.guid,
        field,
      });
    },
    [setAutoAssignFieldMutation, selectedSet],
  );

  const resetAutoAssignFn = useCallback(async () => {
    if (!selectedSet) return;
    await resetAutoAssignMutation.mutateAsync(selectedSet.guid);
  }, [resetAutoAssignMutation, selectedSet]);

  const setScanOnlyFn = useCallback(
    async (config: ScanOnlyConfig) => {
      if (!selectedSet) return;
      await setScanOnlyMutation.mutateAsync({
        guid: selectedSet.guid,
        config,
      });
    },
    [setScanOnlyMutation, selectedSet],
  );

  const setRepackConfigFn = useCallback(
    async (config: RepackConfigPatch) => {
      if (!selectedSet) return false;
      const result = await setRepackConfigMutation.mutateAsync({
        guid: selectedSet.guid,
        config,
      });
      return !!(result.success && result.data);
    },
    [setRepackConfigMutation, selectedSet],
  );

  const setAlphabetConfigFn = useCallback(
    async (config: AlphabetConfig) => {
      if (!selectedSet) return;
      await setAlphabetConfigMutation.mutateAsync({
        guid: selectedSet.guid,
        config,
      });
    },
    [setAlphabetConfigMutation, selectedSet],
  );

  const setOrderSortConfigFn = useCallback(
    async (config: OrderSortConfig) => {
      if (!selectedSet) return false;
      const result = await setOrderSortConfigMutation.mutateAsync({
        guid: selectedSet.guid,
        config,
      });
      return !!(result.success && result.data);
    },
    [setOrderSortConfigMutation, selectedSet],
  );

  const setAlphabetPassFn = useCallback(
    ({ pass, prefix }: AlphabetStep) =>
      setAlphabetConfigFn({
        isAlphabetMode: true,
        alphabetPass: pass,
        alphabetPrefix: prefix,
      }),
    [setAlphabetConfigFn],
  );

  const stageMode = (patch: Partial<BinModeDraft>) => {
    setModeDraft((prev) => ({ ...(prev ?? modeBaseline), ...patch }));
  };

  const discardMode = () => setModeDraft(null);

  const ensureCatchAll = () => {
    if (configs.some((c) => c.isCatchAll)) return;
    const lastBin = configs[configs.length - 1];
    if (lastBin)
      save({
        binNumber: lastBin.binNumber,
        rules: emptyRuleGroup(),
        isCatchAll: true,
      });
  };

  const saveMode = async () => {
    if (!modeDraft || !selectedSet) return;
    setIsSavingMode(true);
    try {
      if (
        modeDraft.matchGameKeys.join() !== modeBaseline.matchGameKeys.join()
      ) {
        await setMatchGamesMutation.mutateAsync({
          guid: selectedSet.guid,
          gameKeys: modeDraft.matchGameKeys,
        });
      }
      if (modeDraft.autoAssignField !== modeBaseline.autoAssignField) {
        await setAutoAssignFieldFn(modeDraft.autoAssignField);
      }
      if (
        modeDraft.scanOnly !== modeBaseline.scanOnly ||
        modeDraft.scanOnlyMatchedBin !== modeBaseline.scanOnlyMatchedBin ||
        modeDraft.scanOnlyUnmatchedBin !== modeBaseline.scanOnlyUnmatchedBin
      ) {
        await setScanOnlyFn(
          modeDraft.scanOnly
            ? {
                enabled: true,
                matchedBin:
                  modeDraft.scanOnlyMatchedBin ?? SCAN_ONLY_DEFAULT_BIN,
                unmatchedBin:
                  modeDraft.scanOnlyUnmatchedBin ?? SCAN_ONLY_DEFAULT_BIN,
              }
            : { enabled: false },
        );
      }
      if (modeDraft.isRepackMode !== modeBaseline.isRepackMode) {
        const repackSaved = await setRepackConfigFn({
          isRepackMode: modeDraft.isRepackMode,
          repackSlots: selectedSet.repackSlots,
          repackUniqueBy: selectedSet.repackUniqueBy,
          repackSiftRules: selectedSet.repackSiftRules,
        });
        if (repackSaved && modeDraft.isRepackMode) {
          const lastBin = configs[configs.length - 1];
          if (lastBin && !lastBin.isCatchAll) {
            save({
              binNumber: lastBin.binNumber,
              rules: emptyRuleGroup(),
              isCatchAll: true,
            });
          }
        }
      }
      if (
        modeDraft.isChaosMode !== modeBaseline.isChaosMode ||
        modeDraft.chaosBinSize !== modeBaseline.chaosBinSize
      ) {
        await setChaosModeMutation.mutateAsync({
          guid: selectedSet.guid,
          config: {
            isChaosMode: modeDraft.isChaosMode,
            chaosBinSize: modeDraft.chaosBinSize,
          },
        });
        if (modeDraft.isChaosMode) ensureCatchAll();
      }
      if (modeDraft.skipSaving !== modeBaseline.skipSaving) {
        await setSkipSavingMutation.mutateAsync({
          guid: selectedSet.guid,
          skipSaving: modeDraft.skipSaving,
        });
      }
      if (modeDraft.isResortMode !== modeBaseline.isResortMode) {
        await setResortModeMutation.mutateAsync({
          guid: selectedSet.guid,
          isResortMode: modeDraft.isResortMode,
        });
      }
      if (
        modeDraft.fillStorageLocationGuids.join() !==
        modeBaseline.fillStorageLocationGuids.join()
      ) {
        await setFillStorageLocationsMutation.mutateAsync({
          guid: selectedSet.guid,
          storageLocationGuids: modeDraft.fillStorageLocationGuids,
        });
      }
      if (
        modeDraft.isAlphabetMode !== modeBaseline.isAlphabetMode ||
        (modeDraft.isAlphabetMode && alphabetIgnoredWordsChanged)
      ) {
        await setAlphabetConfigFn({
          isAlphabetMode: modeDraft.isAlphabetMode,
          alphabetPass: 0,
          alphabetPrefix: "",
          ...(modeDraft.isAlphabetMode
            ? { alphabetIgnoredWords: draftAlphabetIgnoredWords }
            : {}),
        });
        if (modeDraft.isAlphabetMode) ensureCatchAll();
      }
      if (modeDraft.isOrderSortMode !== modeBaseline.isOrderSortMode) {
        await setOrderSortConfigFn({ isOrderSortMode: modeDraft.isOrderSortMode });
        if (modeDraft.isOrderSortMode) ensureCatchAll();
      }
      setModeDraft(null);
    } finally {
      setIsSavingMode(false);
    }
  };

  const saveGameSortBins = async (assignments: GameSortBinAssignment[]) => {
    if (!selectedSet) return false;
    const newId = () => crypto.randomUUID();
    const presetTarget = { gameGuid: activeGameGuid, presetGuid: selectedSet.guid };
    const catchAllBinNumber = gameSortCatchAllBinNumber(configs);
    const catchAllConfig = configs.find((config) => config.binNumber === catchAllBinNumber);
    if (catchAllConfig && !catchAllConfig.isCatchAll) {
      const catchAllResult = await saveBinMutation.mutateAsync({
        ...presetTarget,
        binNumber: catchAllConfig.binNumber,
        rules: emptyRuleGroup(),
        isCatchAll: true,
      });
      if (!catchAllResult.success) return false;
    }
    for (const assignment of changedGameSortBinAssignments(assignments, configs)) {
      const binResult = await saveBinMutation.mutateAsync({
        ...presetTarget,
        binNumber: assignment.binNumber,
        rules: gameSortBinRules(assignment.gameKey, newId),
      });
      if (!binResult.success) return false;
    }
    const matchGameKeys = gameSortMatchGameKeys(
      assignments.map((assignment) => gameSortBinRules(assignment.gameKey, newId)),
    );
    if (matchGameKeys.join() !== selectedSet.matchGameKeys.join()) {
      const matchGamesResult = await setMatchGamesMutation.mutateAsync({
        guid: selectedSet.guid,
        gameKeys: matchGameKeys,
      });
      if (!matchGamesResult.success) return false;
    }
    if (!selectedSet.skipSaving) {
      const skipSavingResult = await setSkipSavingMutation.mutateAsync({
        guid: selectedSet.guid,
        skipSaving: true,
      });
      if (!skipSavingResult.success) return false;
    }
    return true;
  };

  const requestSelectBin = useCallback(
    (bin: number) => {
      if (bin === selectedBin) return;
      if (isBinFormDirty && !keepsBinDrafts) {
        setPendingBinNumber(bin);
        return;
      }
      setSelectedBinState(bin);
    },
    [selectedBin, isBinFormDirty, keepsBinDrafts],
  );

  const confirmBinSwitch = useCallback(() => {
    if (pendingBinNumber !== null) setSelectedBinState(pendingBinNumber);
    setPendingBinNumber(null);
  }, [pendingBinNumber]);

  const cancelBinSwitch = useCallback(() => setPendingBinNumber(null), []);

  return (
    <BinConfigsContext
      value={{
        configs,
        sets,
        fieldDefinitions,
        ruleFieldDefinitions,
        gameKey,
        hasGame,
        hasCollection,
        sortsByGame,
        apiDocsUrl,
        isPending,
        isActivating,
        isPresetMutating,
        hasCatchAll,
        selectedBin,
        setSelectedBin: requestSelectBin,
        isBinFormDirty,
        setBinFormDirty,
        selectedConfig,
        selectedSet,
        save,
        saveAsync,
        usesRuleBuilder,
        usesBinCopyRules,
        keepsBinDrafts,
        binDrafts,
        draftConfigs,
        setBinDraft,
        clearBinDrafts,
        emptyBin,
        emptyAllBins,
        activateSet: activateSetFn,
        createSet: createSetFn,
        importSet: importSetFn,
        saveSet: saveSetFn,
        renameSet: renameSetFn,
        deleteSet: deleteSetFn,
        setAutoAssignField: setAutoAssignFieldFn,
        resetAutoAssign: resetAutoAssignFn,
        setScanOnly: setScanOnlyFn,
        setRepackConfig: setRepackConfigFn,
        setAlphabetPass: setAlphabetPassFn,
        setOrderSortConfig: setOrderSortConfigFn,
        effectiveMode,
        isModeDirty,
        isSavingMode,
        stageMode,
        saveMode,
        saveGameSortBins,
        discardMode,
      }}
    >
      {children}

      <Dialog
        open={pendingBinNumber !== null}
        onOpenChange={(open) => {
          if (!open) cancelBinSwitch();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tCommon("unsavedChanges.leaveTitle")}</DialogTitle>
            <DialogDescription>
              {tCommon("unsavedChanges.leaveDescription")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={cancelBinSwitch}>
              {tCommon("unsavedChanges.keepEditing")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmBinSwitch}
            >
              {tCommon("unsavedChanges.discardAndLeave")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BinConfigsContext>
  );
}

export function useBinConfigs() {
  const context = useContext(BinConfigsContext);
  if (!context) {
    throw new Error("useBinConfigs must be used within a BinConfigsProvider");
  }
  return context;
}
