import { AdminHub } from "@/features/admin/components/admin-hub";
import { AdminMobileMenu } from "@/features/admin/components/admin-mobile-menu";
import { useIsMobile } from "@/hooks/use-is-mobile";

export default function AdminIndexPage() {
  const isMobile = useIsMobile();
  return isMobile ? <AdminMobileMenu /> : <AdminHub />;
}
