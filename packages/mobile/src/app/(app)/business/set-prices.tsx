import type { SetPricesTab } from "@magic-vault/shared";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useMobilePricing } from "@/features/business/api/use-mobile-pricing";
import { RepricePreview } from "@/features/business/components/reprice-preview";
import { SetCostForm } from "@/features/business/components/set-cost-form";
import { SetSellPriceForm } from "@/features/business/components/set-sell-price-form";
import { readSetPricesSelection } from "@/features/business/lib/set-prices-selection-store";
import { useTheme } from "@/hooks/use-theme";

export default function SetPricesScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const [selection] = useState(readSetPricesSelection);
  const { setPricesTabs: tabs } = useMobilePricing();
  const [selectedTab, setSelectedTab] = useState<SetPricesTab>("sell");
  const tab = tabs.includes(selectedTab) ? selectedTab : tabs[0];
  const scanIds = useMemo(() => selection?.scanIds ?? [], [selection]);
  const scope = useMemo(() => ({ scanIds }), [scanIds]);
  const finish = () => {
    selection?.onFinished();
    router.back();
  };
  const header =
    tab && tabs.length > 1 ? (
      <SegmentedControl<SetPricesTab>
        options={tabs.map((value) => ({ value, label: t(`business.setPrices.tabs.${value}`) }))}
        value={tab}
        onChange={setSelectedTab}
      />
    ) : null;
  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={t("business.setPrices.title", { count: scanIds.length })}
        subtitle={t("business.setPrices.description")}
      />
      {tab === "sell" ? <SetSellPriceForm scanIds={scanIds} header={header} onDone={finish} /> : null}
      {tab === "cost" ? <SetCostForm scanIds={scanIds} header={header} onDone={finish} /> : null}
      {tab === "reprice" ? <RepricePreview scope={scope} header={header} onDone={finish} /> : null}
    </View>
  );
}
