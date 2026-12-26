import { MobileListRow } from "@/components/mobile-list-row";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { AlphabetPanel } from "@/features/bins/components/alphabet-panel";
import { AutoAssignPanel } from "@/features/bins/components/auto-assign-panel";
import { OrderSortPanel } from "@/features/bins/components/order-sort-panel";
import { BinConfigPanel } from "@/features/bins/components/bin-config-panel";
import { BinList } from "@/features/bins/components/bin-list";
import { BinRulesMenu } from "@/features/bins/components/bin-rules-menu";
import { GameSortBinsPanel } from "@/features/bins/components/game-sort-bins-panel";
import { AddPassDialog } from "@/features/bins/components/add-pass-dialog";
import { MobileCheckFirstOrder } from "@/features/bins/components/mobile-check-first-order";
import { SortTestButton } from "@/features/bins/components/sort-test-button";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { MobilePresetSelector } from "@/features/bins/components/mobile-preset-selector";
import { MobileStoragePlan } from "@/features/bins/components/mobile-storage-plan";
import { PresetDescriptionNote } from "@/features/bins/components/preset-description-note";
import { RepackPanel } from "@/features/bins/components/repack-panel";
import { BinBoard } from "@/features/bins/components/bin-board";
import { useShowsRuleList } from "@/features/bins/api/use-shows-rule-list";
import {
  MOBILE_BINS_BIN_PARAM,
  MOBILE_BINS_SCREEN_PARAM,
  presetWorkflowPath,
  SORTING_PASSES_FLAG,
  SORTING_RULES_PRESET_PARAM,
} from "@/lib/constants/bins";
import {
  MOBILE_LIST_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
  MOBILE_PAGE_BODY_CLASS,
} from "@/lib/constants/nav";
import type { MobileBinsScreen } from "@/lib/interfaces/bins";
import { cn } from "@/lib/utils";
import { binSetMode, checkedFirstBins } from "@magic-vault/shared";
import { useActivePresetWorkflow } from "@/features/bins/api/use-active-preset-workflow";
import {
  IconAdjustmentsHorizontal,
  IconListNumbers,
  IconPackages,
  IconPlus,
  IconSortAscending,
} from "@tabler/icons-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

export function MobileBins() {
  const { t } = useTranslation("bins");
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    configs,
    selectedBin,
    setSelectedBin,
    selectedSet,
    isModeDirty,
    sortsByGame,
  } = useBinConfigs();
  const activeWorkflow = useActivePresetWorkflow();
  const hasSorterTools = useFeatureFlag("mobileSorterTools");
  const hasSortingPasses = useFeatureFlag(SORTING_PASSES_FLAG);
  const [isAddingPass, setIsAddingPass] = useState(false);
  const [isStoragePlanOpen, setIsStoragePlanOpen] = useState(false);

  const binParam = Number(searchParams.get(MOBILE_BINS_BIN_PARAM));
  const openBinNumber = configs.some((config) => config.binNumber === binParam)
    ? binParam
    : null;
  const screenParam = searchParams.get(MOBILE_BINS_SCREEN_PARAM);
  const screen: MobileBinsScreen =
    openBinNumber != null
      ? "bin"
      : screenParam === "mode"
        ? "mode"
        : screenParam === "repack" && selectedSet?.isRepackMode
          ? "repack"
          : screenParam === "order" && hasSorterTools
            ? "order"
            : "overview";

  useEffect(() => {
    if (openBinNumber != null && openBinNumber !== selectedBin) {
      setSelectedBin(openBinNumber);
    }
  }, [openBinNumber, selectedBin, setSelectedBin]);

  const editedPresetGuid = searchParams.get(SORTING_RULES_PRESET_PARAM);
  const presetParams: Record<string, string> = editedPresetGuid
    ? { [SORTING_RULES_PRESET_PARAM]: editedPresetGuid }
    : {};

  const openScreen = (params: Record<string, string>) => {
    setIsStoragePlanOpen(false);
    setSearchParams({ ...presetParams, ...params });
  };

  const goBack = useCallback(() => {
    if (location.key !== "default") navigate(-1);
    else setSearchParams(editedPresetGuid ? { [SORTING_RULES_PRESET_PARAM]: editedPresetGuid } : {}, { replace: true });
  }, [editedPresetGuid, location.key, navigate, setSearchParams]);

  const savedMode = binSetMode(selectedSet);
  const modeLabel =
    savedMode === "rules"
      ? t("mobileBins.rulesMode")
      : t(`presetSelector.modeBadges.${savedMode}`);

  const screenBody = (content: ReactNode) => (
    <div
      className={cn(
        "@container min-h-0 flex-1 overflow-y-auto",
        MOBILE_NAV_SCROLL_PADDING_CLASS,
      )}
    >
      <div className={cn(MOBILE_PAGE_BODY_CLASS, "gap-4")}>{content}</div>
    </div>
  );

  const showsRuleList = useShowsRuleList();

  if (screen === "bin" && openBinNumber != null) {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <MobilePageHeader
          title={t("binLabel", { number: openBinNumber })}
          subtitle={selectedSet?.name}
          onBack={goBack}
        />
        {screenBody(<BinConfigPanel showTitle={false} />)}
      </div>
    );
  }

  if (screen === "mode" && isStoragePlanOpen) {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <MobilePageHeader
          title={t("storagePlan.heading")}
          subtitle={selectedSet?.name}
          onBack={() => setIsStoragePlanOpen(false)}
        />
        {screenBody(<MobileStoragePlan />)}
      </div>
    );
  }

  if (screen === "mode") {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <MobilePageHeader
          title={t("sortingModePanel.title")}
          subtitle={selectedSet?.name}
          onBack={goBack}
        />
        {screenBody(
          <AutoAssignPanel onOpenStoragePlan={() => setIsStoragePlanOpen(true)} />,
        )}
      </div>
    );
  }

  if (screen === "order") {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <MobilePageHeader
          title={t("ruleBuilder.checkFirst.orderTitle")}
          subtitle={selectedSet?.name}
          onBack={goBack}
        />
        {screenBody(<MobileCheckFirstOrder />)}
      </div>
    );
  }

  if (screen === "repack") {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <MobilePageHeader
          title={t("repackPanel.heading")}
          subtitle={selectedSet?.name}
          onBack={goBack}
        />
        {screenBody(<RepackPanel />)}
      </div>
    );
  }

  if (sortsByGame) {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <MobilePageHeader title={t("page.title")} />
        {screenBody(
          <>
            <MobilePresetSelector />
            <GameSortBinsPanel />
          </>,
        )}
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <MobilePageHeader
        title={t("page.title")}
        actions={<BinRulesMenu className="shrink-0" />}
      />
      {screenBody(
        <>
          <MobilePresetSelector />
          <PresetDescriptionNote />
          {selectedSet && (
            <div className={MOBILE_LIST_CLASS}>
              <MobileListRow
                icon={<IconAdjustmentsHorizontal />}
                label={t("sortingModePanel.title")}
                value={modeLabel}
                onClick={() => openScreen({ [MOBILE_BINS_SCREEN_PARAM]: "mode" })}
              />
              {activeWorkflow.workflow && (
                <MobileListRow
                  icon={<IconListNumbers />}
                  label={t("presetWorkflows.editStages")}
                  value={t("presetWorkflows.stageOf", {
                    number: activeWorkflow.stageNumber,
                    count: activeWorkflow.stageCount,
                  })}
                  to={presetWorkflowPath(activeWorkflow.workflow.guid)}
                />
              )}
              {selectedSet.isRepackMode && !isModeDirty && (
                <MobileListRow
                  icon={<IconPackages />}
                  label={t("repackPanel.heading")}
                  onClick={() =>
                    openScreen({ [MOBILE_BINS_SCREEN_PARAM]: "repack" })
                  }
                />
              )}
              {hasSorterTools && showsRuleList && checkedFirstBins(configs).length > 1 && (
                <MobileListRow
                  icon={<IconSortAscending />}
                  label={t("ruleBuilder.checkFirst.orderEntry")}
                  onClick={() =>
                    openScreen({ [MOBILE_BINS_SCREEN_PARAM]: "order" })
                  }
                />
              )}
              {hasSorterTools && hasSortingPasses && (
                <MobileListRow
                  icon={<IconPlus />}
                  label={t("passes.add")}
                  description={t("passes.addHint")}
                  onClick={() => setIsAddingPass(true)}
                />
              )}
            </div>
          )}
          {hasSorterTools && showsRuleList && selectedSet && (
            <SortTestButton disabled={isModeDirty} />
          )}
          <AddPassDialog open={isAddingPass} onClose={() => setIsAddingPass(false)} />
          <AlphabetPanel />
          <OrderSortPanel />
          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-sm font-semibold text-foreground">
              {t("mobileBins.binsTitle")}
            </h2>
            {showsRuleList ? (
              <BinBoard
                onOpenBin={(binNumber) =>
                  openScreen({ [MOBILE_BINS_BIN_PARAM]: String(binNumber) })
                }
              />
            ) : (
              <BinList
                onOpenBin={(binNumber) => {
                  setSelectedBin(binNumber);
                  openScreen({ [MOBILE_BINS_BIN_PARAM]: String(binNumber) });
                }}
              />
            )}
          </section>
        </>,
      )}
    </div>
  );
}
