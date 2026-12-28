import { useBusinessAccess } from "@/features/business/api/use-business";
import { useSellingToolsEnabled } from "@/features/business/api/use-selling-tools-enabled";
import { useDataSectionOn } from "@/features/data-sections/api/use-data-section-on";
import { useIsMobile } from "@/hooks/use-is-mobile";

export function useStaffReportAvailable(): boolean {
  const isMobile = useIsMobile();
  const { access } = useBusinessAccess();
  const hasSellingTools = useSellingToolsEnabled();
  const showsChangeHistory = useDataSectionOn("changeHistory");
  const showsScanStats = useDataSectionOn("scanStats");
  if (!showsChangeHistory || !showsScanStats || !hasSellingTools) return false;
  return !isMobile || !!access?.canViewActivity;
}
