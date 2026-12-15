import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useRef } from "react";
import {
  SORTER_LED_DEFAULT_BRIGHTNESS,
  ledRuleFlash,
  selectCardLedRule,
  selectEventLedRule,
  type FieldMeta,
  type LedRule,
  type LedRuleEvent,
  type PlayingCard,
} from "@magic-vault/shared";
import { ledRulesQueryOptions } from "@/features/led-rules/api/led-rules";
import { useLedRulesEnabled, useSoundAndLightRulesEnabled } from "@/features/led-rules/api/use-led-rules-enabled";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useActiveOrgId } from "@/hooks/use-org";
import type { LedRulePlayer } from "@/lib/interfaces/led-rules";

export function useLedRulePlayer(gameGuid: string | undefined, fieldDefinitions: FieldMeta[]): LedRulePlayer {
  const orgId = useActiveOrgId();
  const isEnabled = useLedRulesEnabled();
  const withSounds = useSoundAndLightRulesEnabled();
  const { data: rules = [] } = useQuery(ledRulesQueryOptions(orgId, gameGuid, isEnabled, withSounds));
  const { device, canPlayLedEffects, playLedFlash } = useSorter();
  const latestRef = useRef({ rules, gameGuid, fieldDefinitions, canPlayLedEffects, playLedFlash, brightness: 0 });
  latestRef.current = {
    rules: isEnabled ? rules : [],
    gameGuid,
    fieldDefinitions,
    canPlayLedEffects,
    playLedFlash,
    brightness: device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS,
  };

  const play = useCallback((rule: LedRule | null) => {
    const latest = latestRef.current;
    if (!rule || !latest.canPlayLedEffects) return;
    void latest.playLedFlash(ledRuleFlash(rule, latest.brightness));
  }, []);

  return useMemo(
    () => ({
      flashForCard: (card: PlayingCard) => {
        const latest = latestRef.current;
        play(selectCardLedRule(card, latest.rules, latest.gameGuid, latest.fieldDefinitions));
      },
      flashForEvent: (event: LedRuleEvent) => play(selectEventLedRule(event, latestRef.current.rules)),
    }),
    [play],
  );
}
