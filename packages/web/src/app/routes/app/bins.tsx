import { useSortingRulesVisited } from "@/features/home/lib/setup-checklist-flags";
import {
  BinConfigsProvider,
  useBinConfigs,
} from "@/features/bins/api/use-bin-configs";
import { AlphabetPanel } from "@/features/bins/components/alphabet-panel";
import { AutoAssignPanel } from "@/features/bins/components/auto-assign-panel";
import { OrderSortPanel } from "@/features/bins/components/order-sort-panel";
import { BinList } from "@/features/bins/components/bin-list";
import { FlowSidebar } from "@/features/bins/components/flow-sidebar";
import { FlowEditorProvider } from "@/features/bins/api/flow-editor";
import { MobileBins } from "@/features/bins/components/mobile-bins";
import { BinRulesMenu } from "@/features/bins/components/bin-rules-menu";
import { GameSortBinsPanel } from "@/features/bins/components/game-sort-bins-panel";
import { NoGameBanner } from "@/features/bins/components/no-game-banner";
import { NonEnglishRulesBanner } from "@/features/bins/components/non-english-rules-banner";
import { PresetActionsBar } from "@/features/bins/components/preset-actions-bar";
import { PresetDescriptionNote } from "@/features/bins/components/preset-description-note";
import { PassTabs } from "@/features/bins/components/pass-tabs";
import { useSortingPasses } from "@/features/bins/api/use-sorting-passes";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { PresetStagesPanel } from "@/features/bins/components/preset-stages-panel";
import { RepackPanel } from "@/features/bins/components/repack-panel";
import { RepackTour } from "@/features/bins/components/repack-tour";
import { RulesWorkspace } from "@/features/bins/components/rules-workspace";
import { SortingRulesIntro } from "@/features/bins/components/sorting-rules-intro";
import { SortingRulesTour } from "@/features/bins/components/sorting-rules-tour";
import { SaveBarGroup } from "@/components/save-bar-group";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { EditingStagePresetBanner } from "@/features/bins/components/editing-stage-preset-banner";
import { MultiStageRulesRedirect } from "@/features/bins/components/multi-stage-rules-redirect";
import { StoragePlanPanel } from "@/features/bins/components/storage-plan-panel";
import { ViewTabs } from "@/components/view-tabs";
import {
  BINS_PAGE_VIEWS,
  BINS_VIEW_PARAM,
  SORTING_PASSES_FLAG,
  SORTING_RULES_PRESET_PARAM,
} from "@/lib/constants/bins";
import type { AutoAssignPanelProps, BinsPageView } from "@/lib/interfaces/bins";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

function BinsHelpTour({ className }: { className?: string }) {
  const { selectedSet } = useBinConfigs();
  return selectedSet?.isRepackMode ? (
    <RepackTour className={className} />
  ) : (
    <SortingRulesTour className={className} />
  );
}

function BinsPassesPanel() {
  const { isEnabled } = useSortingPasses();
  return isEnabled ? <PassTabs /> : <PresetStagesPanel />;
}

function BinsMultiStageRedirect() {
  const usesPasses = useFeatureFlag(SORTING_PASSES_FLAG);
  const isMobile = useIsMobile();
  return usesPasses && !isMobile ? null : <MultiStageRulesRedirect />;
}

function BinsEditingBanner() {
  const { workflow } = useSortingPasses();
  const isMobile = useIsMobile();
  return workflow && !isMobile ? null : <EditingStagePresetBanner />;
}

function RulesSidebarModePanel({ onOpenStoragePlan }: AutoAssignPanelProps) {
  const { sortsByGame } = useBinConfigs();
  return sortsByGame ? null : <AutoAssignPanel onOpenStoragePlan={onOpenStoragePlan} />;
}

function RulesViewContent() {
  const { sortsByGame } = useBinConfigs();
  if (sortsByGame) return <GameSortBinsPanel />;
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <SortingRulesIntro />
        <div className="flex shrink-0 items-center gap-1.5">
          <BinRulesMenu />
          <BinsHelpTour />
        </div>
      </div>
      <PresetDescriptionNote />
      <BinsPassesPanel />
      <RepackPanel />
      <AlphabetPanel />
      <OrderSortPanel />
      <RulesWorkspace />
    </>
  );
}

export default function BinsPage() {
  const { t } = useTranslation("common");
  const [, setHasVisitedSortingRules] = useSortingRulesVisited();
  useEffect(() => {
    setHasVisitedSortingRules(true);
  }, [setHasVisitedSortingRules]);
  const { t: tBins } = useTranslation("bins");
  const [searchParams] = useSearchParams();
  const editingPresetGuid = searchParams.get(SORTING_RULES_PRESET_PARAM);
  const isMobile = useIsMobile();
  const [view, setView] = useState<BinsPageView>(() =>
    BINS_PAGE_VIEWS.find((key) => key === searchParams.get(BINS_VIEW_PARAM)) ??
    "rules",
  );

  const content = isMobile ? (
    <MobileBins />
  ) : (
    <SaveBarGroup>
      <FlowEditorProvider>
      <div className="grid grid-cols-12 flex-1 min-h-0 overflow-hidden">
        <h1 className="sr-only">{t("nav.sortingRules")}</h1>
        <section className="col-span-4 lg:col-span-3 overflow-hidden flex flex-col h-full border-r p-2 gap-2 bg-sidebar/70">
          <PresetActionsBar />
          <RulesSidebarModePanel onOpenStoragePlan={() => setView("storage")} />
          <BinList />
          <FlowSidebar />
        </section>
        <section className="col-span-8 lg:col-span-9 overflow-y-auto max-h-full @container p-4 md:px-3 md:py-2 flex flex-col gap-4 md:gap-2">
          <ViewTabs
            label={tBins("storagePlan.tabs.label")}
            value={view}
            onChange={setView}
            items={BINS_PAGE_VIEWS.map((key) => ({
              key,
              label: tBins(`storagePlan.tabs.${key}`),
            }))}
          />
          {view === "storage" ? (
            <StoragePlanPanel />
          ) : (
            <RulesViewContent />
          )}
        </section>
      </div>
      </FlowEditorProvider>
    </SaveBarGroup>
  );

  return (
    <BinConfigsProvider editingPresetGuid={editingPresetGuid}>
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        {!editingPresetGuid && <BinsMultiStageRedirect />}
        <NoGameBanner />
        <BinsEditingBanner />
        <NonEnglishRulesBanner />
        {content}
      </div>
    </BinConfigsProvider>
  );
}
