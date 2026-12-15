import { useOrg } from "@/features/companies/api/use-organization";
import { ledRulesQueryOptions } from "@/features/led-rules/api/led-rules";
import { useSoundAndLightRulesEnabled } from "@/features/led-rules/api/use-sound-and-light-rules-enabled";
import {
  soundClipsQueryOptions,
  soundRulesQueryOptions,
} from "@/features/sounds/api/sounds";
import {
  isSoundPlaying,
  playSoundExclusively,
} from "@/features/sounds/lib/sound-playback";
import { useSecondaryRequestsEnabled } from "@/lib/initial-load-context";
import {
  selectEventRuleSound,
  selectScanSound,
  type FieldMeta,
  type LedRuleEvent,
  type PlayingCard,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef } from "react";

export function useSoundRulePlayer(
  gameGuid: string | undefined,
  fieldDefinitions: FieldMeta[],
) {
  const { activeOrg } = useOrg();
  const areSecondaryRequestsEnabled = useSecondaryRequestsEnabled();
  const hasEventSounds = useSoundAndLightRulesEnabled();
  const { data: rules = [] } = useQuery({
    ...soundRulesQueryOptions(activeOrg?.id, gameGuid),
    enabled: !!activeOrg?.id && !!gameGuid && areSecondaryRequestsEnabled,
  });
  const { data: eventRules = [] } = useQuery({
    ...ledRulesQueryOptions(activeOrg?.id, gameGuid, true),
    enabled: !!activeOrg?.id && hasEventSounds && areSecondaryRequestsEnabled,
  });
  const clipGuidsUsedByEnabledRules = useMemo(
    () =>
      new Set([
        ...rules
          .filter((rule) => rule.isEnabled && rule.clipGuid)
          .map((rule) => rule.clipGuid!),
        ...(hasEventSounds ? eventRules : [])
          .filter((rule) => rule.isEnabled && rule.trigger === "event" && rule.soundClipGuid)
          .map((rule) => rule.soundClipGuid!),
      ]),
    [rules, eventRules, hasEventSounds],
  );
  const { data: clips = [] } = useQuery({
    ...soundClipsQueryOptions(activeOrg?.id),
    enabled: !!activeOrg?.id && clipGuidsUsedByEnabledRules.size > 0,
  });

  const audioByClipRef = useRef(new Map<string, HTMLAudioElement>());
  useEffect(() => {
    const next = new Map<string, HTMLAudioElement>();
    for (const clip of clips) {
      if (!clip.url || !clipGuidsUsedByEnabledRules.has(clip.guid)) continue;
      const existing = audioByClipRef.current.get(clip.guid);
      if (existing && existing.src === clip.url) {
        next.set(clip.guid, existing);
        continue;
      }
      const audio = new Audio(clip.url);
      audio.preload = "auto";
      next.set(clip.guid, audio);
    }
    audioByClipRef.current = next;
  }, [clips, clipGuidsUsedByEnabledRules]);

  const latestRef = useRef({ rules, eventRules, hasEventSounds, fieldDefinitions });
  latestRef.current = { rules, eventRules, hasEventSounds, fieldDefinitions };

  const playClip = useCallback((clipGuid: string | null) => {
    if (isSoundPlaying()) return;
    const audio = clipGuid ? audioByClipRef.current.get(clipGuid) : undefined;
    if (audio) playSoundExclusively(audio);
  }, []);

  const playForCard = useCallback(
    (card: PlayingCard) => {
      const { rules: currentRules, fieldDefinitions: fields } = latestRef.current;
      playClip(selectScanSound(card, currentRules, fields));
    },
    [playClip],
  );

  const playForEvent = useCallback(
    (event: LedRuleEvent) => {
      const latest = latestRef.current;
      if (latest.hasEventSounds) playClip(selectEventRuleSound(event, latest.eventRules));
    },
    [playClip],
  );

  return useMemo(() => ({ playForCard, playForEvent }), [playForCard, playForEvent]);
}
