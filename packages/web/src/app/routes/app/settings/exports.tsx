import { SettingsSectionsSkeleton } from "@/components/settings-section-skeleton";
import { useBilling } from "@/features/billing/api/use-billing";
import { CsvExportTemplateList } from "@/features/csv-export-templates/components/csv-export-template-list";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { CSV_EXPORT_TEMPLATES_SKELETON_SECTIONS } from "@/lib/constants/csv-export-templates";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { Navigate } from "react-router-dom";

export default function SettingsExportsPage() {
  const { billing } = useBilling();
  const isEnabled = useFeatureFlag("customCsvExports");
  const hasMobileAccountTools = useFeatureFlag("mobileAccountTools");
  const isMobile = useIsMobile();
  const isAvailable = isEnabled && (!isMobile || hasMobileAccountTools);

  if (billing && !isAvailable) return <Navigate to={SETTINGS_PATHS.root} replace />;
  if (!billing) return <SettingsSectionsSkeleton sections={CSV_EXPORT_TEMPLATES_SKELETON_SECTIONS} />;
  return <CsvExportTemplateList />;
}
