import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TabStrip } from "@/components/ui/tab-strip";
import { BUSINESS_OVERVIEW_VIEW } from "@/lib/constants/business";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { BusinessStageSwitcherProps, BusinessStageTab, BusinessStageView } from "@/lib/interfaces/business";

export function BusinessStageSwitcher({ view, stages, onOpenView }: BusinessStageSwitcherProps) {
  const { t } = useTranslation();
  const currentStage = stages.find(({ views }) => views.some((candidate) => candidate === view));
  const currentView = currentStage?.views.find((candidate) => candidate === view);
  const tabs: BusinessStageTab[] = [BUSINESS_OVERVIEW_VIEW, ...stages.map(({ stage }) => stage)];
  const currentTab = currentStage?.stage ?? BUSINESS_OVERVIEW_VIEW;

  const openTab = (tab: BusinessStageTab) => {
    if (tab === currentTab) return;
    const nextStage = stages.find(({ stage }) => stage === tab);
    onOpenView(nextStage ? nextStage.views[0] : BUSINESS_OVERVIEW_VIEW);
  };

  return (
    <View style={{ gap: SPACING.md }}>
      <View style={{ marginHorizontal: -SCREEN_GUTTER }}>
        <TabStrip<BusinessStageTab>
          accessibilityLabel={t("business.viewSwitcher")}
          itemGap={SPACING.sm}
          value={currentTab}
          onChange={openTab}
          items={tabs.map((tab) => ({
            value: tab,
            label: tab === BUSINESS_OVERVIEW_VIEW ? t("business.views.overview") : t(`business.stages.${tab}`),
          }))}
        />
      </View>
      {currentStage && currentView && currentStage.views.length > 1 ? (
        <SegmentedControl<BusinessStageView>
          options={currentStage.views.map((value) => ({ value, label: t(`business.views.${value}`) }))}
          value={currentView}
          onChange={onOpenView}
        />
      ) : null}
    </View>
  );
}
