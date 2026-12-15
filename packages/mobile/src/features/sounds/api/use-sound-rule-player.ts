import { useQuery } from "@tanstack/react-query";
import type { AudioPlayer } from "expo-audio";
import { useEffect, useMemo, useRef } from "react";
import {
  selectEventRuleSound,
  selectScanSound,
  type FieldMeta,
  type LedRuleEvent,
  type PlayingCard,
} from "@magic-vault/shared";
import { ledRulesQueryOptions } from "@/features/led-rules/api/led-rules";
import { useSoundAndLightRulesEnabled } from "@/features/led-rules/api/use-led-rules-enabled";
import { soundClipsQueryOptions, soundRulesQueryOptions } from "@/features/sounds/api/sounds";
import { createClipPlayer, isSoundPlaying, playSoundExclusively } from "@/features/sounds/lib/sound-playback";
import { useActiveOrgId } from "@/hooks/use-org";

export function useSoundRulePlayer(gameGuid: string | undefined, fieldDefinitions: FieldMeta[]) {
  const orgId = useActiveOrgId();
  const { data: rules = [] } = useQuery(soundRulesQueryOptions(orgId, gameGuid));
  const { data: clips = [] } = useQuery(soundClipsQueryOptions(orgId));
  const withEventSounds = useSoundAndLightRulesEnabled();
  const { data: eventRules = [] } = useQuery(ledRulesQueryOptions(orgId, gameGuid, withEventSounds, true));
  const playersRef = useRef(new Map<string, { url: string; player: AudioPlayer }>());

  useEffect(() => {
    const next = new Map<string, { url: string; player: AudioPlayer }>();
    for (const clip of clips) {
      if (!clip.url) continue;
      const existing = playersRef.current.get(clip.guid);
      if (existing && existing.url === clip.url) {
        next.set(clip.guid, existing);
        continue;
      }
      existing?.player.remove();
      next.set(clip.guid, { url: clip.url, player: createClipPlayer(clip.url) });
    }
    for (const [guid, entry] of playersRef.current) {
      if (!next.has(guid)) entry.player.remove();
    }
    playersRef.current = next;
  }, [clips]);

  useEffect(
    () => () => {
      for (const entry of playersRef.current.values()) entry.player.remove();
      playersRef.current = new Map();
    },
    [],
  );

  const latestRef = useRef({ rules, fieldDefinitions, eventRules });
  latestRef.current = { rules, fieldDefinitions, eventRules: withEventSounds ? eventRules : [] };

  return useMemo(() => {
    const playClip = (clipGuid: string | null) => {
      if (!clipGuid || isSoundPlaying()) return;
      const entry = playersRef.current.get(clipGuid);
      if (entry) playSoundExclusively(entry.player);
    };
    return {
      playForCard: (card: PlayingCard) => {
        const { rules: currentRules, fieldDefinitions: fields } = latestRef.current;
        playClip(selectScanSound(card, currentRules, fields));
      },
      playForEvent: (event: LedRuleEvent) => playClip(selectEventRuleSound(event, latestRef.current.eventRules)),
    };
  }, []);
}
