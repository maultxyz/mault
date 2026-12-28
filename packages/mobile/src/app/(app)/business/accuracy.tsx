import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/ui/page-header";
import { AccuracyReport } from "@/features/business/components/accuracy-report";

export default function AccuracyReportScreen() {
  const { t } = useTranslation();
  return (
    <AccuracyReport
      header={
        <PageHeader
          title={t("business.views.accuracy")}
          subtitle={t("business.accuracy.description")}
          onBack={() => router.back()}
        />
      }
    />
  );
}
