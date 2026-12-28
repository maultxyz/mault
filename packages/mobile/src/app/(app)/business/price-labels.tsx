import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/ui/page-header";
import { PriceLabels } from "@/features/business/components/price-labels";

export default function PriceLabelsScreen() {
  const { t } = useTranslation();
  const { source, guid } = useLocalSearchParams<{ source?: string; guid?: string }>();
  return (
    <PriceLabels
      initialSource={source}
      initialSourceGuid={guid}
      header={
        <PageHeader
          title={t("business.priceLabels.title")}
          subtitle={t("business.priceLabels.description")}
          onBack={() => router.back()}
        />
      }
    />
  );
}
