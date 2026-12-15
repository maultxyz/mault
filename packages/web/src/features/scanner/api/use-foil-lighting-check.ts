import { useCollections } from "@/features/collections/api/use-collections";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useSerial } from "@/features/scanner/api/use-serial";
import { useSorterLedControl } from "@/features/scanner/api/use-sorter-led-control";
import { encodeImageAsJpeg } from "@/features/scanner/lib/encode-image-data";
import {
  FOIL_NUDGE_DIAGNOSTIC_IMAGE_WIDTH,
  FOIL_NUDGE_DIAGNOSTIC_JPEG_QUALITY,
} from "@/lib/constants/scanner";
import { delay } from "@/lib/delay";
import { scanLog } from "@/lib/scan-log";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useQuery } from "@tanstack/react-query";
import {
  runScanFoilLighting,
  type CheckFoilByLighting,
} from "@magic-vault/shared";
import { useCallback, useRef } from "react";

export function useFoilLightingCheck(): CheckFoilByLighting {
  const { isReady, firmwareVersion, sendRequest, runWhenIdle } = useSerial();
  const isFoilLightingCheckEnabled = useFeatureFlag("foilLightingCheck");
  const isSorterLedsEnabled = useFeatureFlag("sorterLeds");
  const { activeCollection } = useCollections();
  const isMobile = useIsMobile();
  const { activeOrg } = useOrg();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(activeOrg?.id));
  const { isOn: areLedsOn } = useSorterLedControl();

  const latest = {
    isReady,
    firmwareVersion,
    sendRequest,
    runWhenIdle,
    isEnabled:
      isFoilLightingCheckEnabled &&
      isSorterLedsEnabled &&
      areLedsOn &&
      !isMobile &&
      orgSettings?.foilLightingCheckEnabled === true &&
      !!activeCollection?.game?.key,
  };
  const latestRef = useRef(latest);
  latestRef.current = latest;

  return useCallback<CheckFoilByLighting>(
    async (captureUnderLighting, allLit, printedFoilMarker, isActive) => {
      const current = latestRef.current;
      if (!current.isEnabled || !current.isReady) return null;
      let ranWhileSorterIdle = false;
      const outcome = await current.runWhenIdle(async () => {
        ranWhileSorterIdle = true;
        return runScanFoilLighting({
          isEnabled: current.isEnabled,
          firmwareVersion: current.firmwareVersion,
          allLit,
          printedFoilMarker,
          sendCommand: current.sendRequest,
          capture: captureUnderLighting,
          delay,
          isActive: () => latestRef.current.isReady && (isActive?.() ?? true),
          encodeDiagnostics: (image) =>
            encodeImageAsJpeg(
              image,
              FOIL_NUDGE_DIAGNOSTIC_IMAGE_WIDTH,
              FOIL_NUDGE_DIAGNOSTIC_JPEG_QUALITY,
            ),
        });
      });
      if (!ranWhileSorterIdle)
        scanLog(
          "[foil-lighting] skipped: the sorter was busy with another command",
        );
      return outcome;
    },
    [],
  );
}
