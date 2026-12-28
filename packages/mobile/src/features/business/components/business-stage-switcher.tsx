import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TabStrip } from "@/components/ui/tab-strip";
import { BUSINESS_OVERVIEW_VIEW } from "@/lib/constants/business";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { BusinessStageSwitcherProps, BusinessStageTab, BusinessStageView } from "@/lib/interfaces/business";

export function BusinessStageSwitcher({ view, stages, onOpenView }: BusinessStageSwitcherProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [visibleWidth, setVisibleWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const currentStage = stages.find(({ views }) => views.some((candidate) => candidate === view));
  const currentView = currentStage?.views.find((candidate) => candidate === view);
  const tabs: BusinessStageTab[] = [BUSINESS_OVERVIEW_VIEW, ...stages.map(({ stage }) => stage)];
  const currentTab = currentStage?.stage ?? BUSINESS_OVERVIEW_VIEW;
  const scrolledShare = tabs.indexOf(currentTab) / Math.max(1, tabs.length - 1);
  const scrollOffset = Math.max(0, contentWidth - visibleWidth) * scrolledShare;

  useEffect(() => {
    scrollRef.current?.scrollTo({ x: scrollOffset, animated: false });
  }, [scrollOffset]);

  const openTab = (tab: BusinessStageTab) => {
    if (tab === currentTab) return;
    const nextStage = stages.find(({ stage }) => stage === tab);
    onOpenView(nextStage ? nextStage.views[0] : BUSINESS_OVERVIEW_VIEW);
  };

  return (
    <View style={{ gap: SPACING.sm }}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={t("business.viewSwitcher")}
        style={{ marginHorizontal: -SCREEN_GUTTER, flexGrow: 0 }}
        onLayout={(event) => setVisibleWidth(event.nativeEvent.layout.width)}
        onContentSizeChange={setContentWidth}
      >
        <TabStrip<BusinessStageTab>
          value={currentTab}
          onChange={openTab}
          items={tabs.map((tab) => ({
            value: tab,
            label: tab === BUSINESS_OVERVIEW_VIEW ? t("business.views.overview") : t(`business.stages.${tab}`),
          }))}
        />
      </ScrollView>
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
