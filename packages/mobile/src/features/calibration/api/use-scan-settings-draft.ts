import { clampRegion } from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import {
  DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS,
  DEFAULT_FIXED_CAPTURE_SETTLE_DELAY_MS,
  DEFAULT_CHECK_BOTH_ORIENTATIONS,
  DEFAULT_MATCHES_NEEDED,
  DEFAULT_SCAN_REGION,
  SORTER_LED_DEFAULT_BRIGHTNESS,
  type ScanRegion,
} from "@magic-vault/shared";
import { saveDevice } from "@/features/calibration/api/calibration-configs";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";
import { useDiscardOnTargetChange } from "@/features/calibration/api/use-discard-on-target-change";
import type { DevicePatch, ScanSettingsDraft } from "@/lib/interfaces/calibration";

export function useScanSettingsDraft(): ScanSettingsDraft {
  const target = useCalibrationTarget();
  const queryClient = useQueryClient();
  const device = target.device;
  const [regionDraft, setRegionDraft] = useState<ScanRegion | null>(null);
  const [settleDraft, setSettleDraft] = useState<number | null>(null);
  const [stillCardTimeoutDraft, setStillCardTimeoutDraft] = useState<number | null>(null);
  const [matchesDraft, setMatchesDraft] = useState<number | null>(null);
  const [bothDraft, setBothDraft] = useState<boolean | null>(null);
  const [ledBrightnessDraft, setLedBrightnessDraft] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const region = regionDraft ?? device?.scanRegion ?? DEFAULT_SCAN_REGION;
  const captureSettleDelayMs = settleDraft ?? device?.captureSettleDelayMs ?? DEFAULT_FIXED_CAPTURE_SETTLE_DELAY_MS;
  const captureStillCardTimeoutMs =
    stillCardTimeoutDraft ?? device?.captureStillCardTimeoutMs ?? DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS;
  const matchesNeeded = matchesDraft ?? device?.matchesNeeded ?? DEFAULT_MATCHES_NEEDED;
  const checkBothOrientations = bothDraft ?? device?.checkBothOrientations ?? DEFAULT_CHECK_BOTH_ORIENTATIONS;
  const ledBrightness = ledBrightnessDraft ?? device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS;
  const isDirty =
    regionDraft !== null ||
    settleDraft !== null ||
    stillCardTimeoutDraft !== null ||
    matchesDraft !== null ||
    bothDraft !== null ||
    ledBrightnessDraft !== null;

  const discard = useCallback(() => {
    setRegionDraft(null);
    setSettleDraft(null);
    setStillCardTimeoutDraft(null);
    setMatchesDraft(null);
    setBothDraft(null);
    setLedBrightnessDraft(null);
    setSaveError(false);
  }, []);

  useDiscardOnTargetChange(device?.guid ?? null, discard);

  const save = useCallback(async () => {
    if (!device) return;
    setIsSaving(true);
    setSaveError(false);
    try {
      const patch: DevicePatch = {
        ...(regionDraft ? { scanRegion: region } : {}),
        ...(settleDraft !== null ? { captureSettleDelayMs } : {}),
        ...(stillCardTimeoutDraft !== null ? { captureStillCardTimeoutMs } : {}),
        ...(matchesDraft !== null ? { matchesNeeded } : {}),
        ...(bothDraft !== null ? { checkBothOrientations } : {}),
        ...(ledBrightnessDraft !== null ? { ledBrightness } : {}),
      };
      const saved = await saveDevice(device.guid, patch);
      target.updateDevice(saved);
      await queryClient.invalidateQueries({ queryKey: ["devices"] });
      discard();
    } catch {
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  }, [
    device,
    regionDraft,
    settleDraft,
    stillCardTimeoutDraft,
    matchesDraft,
    bothDraft,
    ledBrightnessDraft,
    region,
    captureSettleDelayMs,
    captureStillCardTimeoutMs,
    matchesNeeded,
    checkBothOrientations,
    ledBrightness,
    target,
    queryClient,
    discard,
  ]);

  return {
    region,
    captureSettleDelayMs,
    captureStillCardTimeoutMs,
    matchesNeeded,
    checkBothOrientations,
    ledBrightness,
    isDirty,
    isSaving,
    saveError,
    setRegion: (next) => setRegionDraft(clampRegion(next)),
    resetRegion: () => setRegionDraft({ ...DEFAULT_SCAN_REGION }),
    setCaptureSettleDelayMs: setSettleDraft,
    setCaptureStillCardTimeoutMs: setStillCardTimeoutDraft,
    setMatchesNeeded: setMatchesDraft,
    setCheckBothOrientations: setBothDraft,
    setLedBrightness: setLedBrightnessDraft,
    save,
    discard,
  };
}
