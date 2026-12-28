import { useQuery } from "@tanstack/react-query";
import type { PiHostSummary } from "@magic-vault/shared";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";
import { billingQueryOptions } from "@/features/org/api/billing";
import { raspberryPisQueryOptions } from "@/features/raspberry-pis/api/raspberry-pis";
import { useMobileSorterToolsEnabled } from "@/features/sorter/api/use-mobile-sorter-tools-enabled";
import { useActiveOrgId } from "@/hooks/use-org";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/config";

export function useCalibrationLinkedPi(): PiHostSummary | null {
  const orgId = useActiveOrgId();
  const deviceGuid = useCalibrationTarget().device?.guid ?? null;
  const hasSorterTools = useMobileSorterToolsEnabled();
  const hasCameraCalibration = useQuery(billingQueryOptions(orgId)).data?.featureFlags?.linkedPiCameraCalibration === true;
  const isEnabled = IS_HOSTED_INSTANCE && hasSorterTools && hasCameraCalibration && !!deviceGuid;
  const hosts = useQuery({ ...raspberryPisQueryOptions(orgId), enabled: isEnabled && !!orgId }).data?.hosts;
  if (!isEnabled) return null;
  return hosts?.find((host) => host.sorterDeviceGuid === deviceGuid) ?? null;
}
