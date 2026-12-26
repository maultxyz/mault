import { Redirect } from "expo-router";
import { useMobileStaffToolsEnabled } from "@/features/admin/api/use-mobile-staff-tools-enabled";
import { AdminGate } from "@/features/admin/components/admin-gate";
import type { AdminGateProps } from "@/lib/interfaces/admin";

export function StaffToolsGate({ requiresPlatformAdmin, children }: AdminGateProps) {
  const isEnabled = useMobileStaffToolsEnabled();
  return (
    <AdminGate requiresPlatformAdmin={requiresPlatformAdmin}>
      {isEnabled ? children : <Redirect href="/admin" />}
    </AdminGate>
  );
}
