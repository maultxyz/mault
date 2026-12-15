import { useDevice } from "@/features/calibration/api/use-device";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { ledRulesQueryOptions } from "@/features/led-rules/api/led-rules";
import { useSoundAndLightRulesEnabled } from "@/features/led-rules/api/use-sound-and-light-rules-enabled";
import { useSorterLeds } from "@/features/scanner/api/use-sorter-leds";
import { useStation } from "@/features/scanner/api/use-stations";
import { usePiHost } from "@/hooks/use-pi-host";
import { useSecondaryRequestsEnabled } from "@/lib/initial-load-context";
import {
  ledRuleFlash,
  selectCardLedRule,
  selectEventLedRule,
  SORTER_LED_DEFAULT_BRIGHTNESS,
  type FieldMeta,
  type LedRule,
  type LedRuleEvent,
  type PlayingCard,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useRef } from "react";

export function useLedRulePlayer(
  gameGuid: string | undefined,
  fieldDefinitions: FieldMeta[],
) {
  const isEnabled = useFeatureFlag("ledRules");
  const withSounds = useSoundAndLightRulesEnabled();
  const { activeOrg } = useOrg();
  const areSecondaryRequestsEnabled = useSecondaryRequestsEnabled();
  const piHost = usePiHost();
  const { index } = useStation();
  const isHostStation = piHost && index === 0;
  const device = useDevice();
  const { canPlayEffects, playFlash } = useSorterLeds();
  const { data: rules = [] } = useQuery({
    ...ledRulesQueryOptions(activeOrg?.id, gameGuid, withSounds),
    enabled:
      isEnabled &&
      !!activeOrg?.id &&
      areSecondaryRequestsEnabled &&
      !isHostStation &&
      canPlayEffects,
  });

  const latestRef = useRef({
    rules,
    fieldDefinitions,
    gameGuid,
    brightness: device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS,
    canPlay: isEnabled && !isHostStation && canPlayEffects,
    playFlash,
  });
  latestRef.current = {
    rules,
    fieldDefinitions,
    gameGuid,
    brightness: device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS,
    canPlay: isEnabled && !isHostStation && canPlayEffects,
    playFlash,
  };

  const play = useCallback((pick: (rules: LedRule[]) => LedRule | null) => {
    const current = latestRef.current;
    if (!current.canPlay) return;
    const rule = pick(current.rules);
    if (rule) void current.playFlash(ledRuleFlash(rule, current.brightness));
  }, []);

  const playForCard = useCallback(
    (card: PlayingCard) =>
      play((rules) =>
        selectCardLedRule(
          card,
          rules,
          latestRef.current.gameGuid,
          latestRef.current.fieldDefinitions,
        ),
      ),
    [play],
  );

  const playForEvent = useCallback(
    (event: LedRuleEvent) => play((rules) => selectEventLedRule(event, rules)),
    [play],
  );

  return useMemo(() => ({ playForCard, playForEvent }), [playForCard, playForEvent]);
}
