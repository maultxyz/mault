import { useIsMobile } from "@/hooks/use-is-mobile";
import { useRole } from "@/hooks/use-role";
import { ADMIN_SECTIONS } from "@/lib/constants/admin";

export function useAdminSections() {
  const { isAdmin } = useRole();
  const isMobile = useIsMobile();
  return ADMIN_SECTIONS.filter(
    (section) => (isAdmin || !section.adminOnly) && (section.showsOnMobile || !isMobile),
  );
}
