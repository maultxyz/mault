import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/ui/page-header";
import { StaffReport } from "@/features/business/components/staff-report";

export default function StaffReportScreen() {
  const { t } = useTranslation();
  return (
    <StaffReport
      header={
        <PageHeader
          title={t("business.views.staff")}
          subtitle={t("business.staff.description")}
          onBack={() => router.back()}
        />
      }
    />
  );
}
