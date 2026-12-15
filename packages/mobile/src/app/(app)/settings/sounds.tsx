import { orderSoundRules } from "@magic-vault/shared";
import { toSoundRulesDraft } from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import type { AudioPlayer } from "expo-audio";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import {
  SOUND_CLIP_MAX_BYTES,
  SOUND_CLIP_NAME_MAX_LENGTH,
  type SoundClip,
  type SoundRule,
  soundRulesDraftFormSchema,
  type SoundRulesDraftFormValues,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { useLedRulesSettings } from "@/features/led-rules/api/use-led-rules-settings";
import { LedRulesSettingsSections } from "@/features/led-rules/components/led-rules-settings-sections";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { RuleEnabledSwitch } from "@/features/settings/components/rule-enabled-switch";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { SettingsSection } from "@/features/settings/components/settings-section";
import {
  deleteSoundClip,
  deleteSoundRule,
  reorderSoundRules,
  soundClipsQueryOptions,
  soundRuleCountQueryOptions,
  soundRulesQueryOptions,
  updateSoundRule,
  uploadSoundClip,
} from "@/features/sounds/api/sounds";
import { createClipPlayer, isPlayerActive, playSoundExclusively, stopSound } from "@/features/sounds/lib/sound-playback";
import { useActiveOrg } from "@/hooks/use-org";
import { SOUND_CLIP_MIME_TYPES } from "@/lib/constants/sounds";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import type { SettingsMessage } from "@/lib/interfaces/settings";

export default function SoundsSettingsScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const org = useActiveOrg();
  const orgId = org?.id ?? null;
  const { collection, gameGuid } = useRulesData();
  const clips = useQuery(soundClipsQueryOptions(orgId));
  const rulesQuery = useQuery(soundRulesQueryOptions(orgId, gameGuid));
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const { data: totalRules = 0 } = useQuery(soundRuleCountQueryOptions(orgId));
  const rules = useMemo(() => rulesQuery.data ?? [], [rulesQuery.data]);
  const lights = useLedRulesSettings();
  const showsSoundRules = !!gameGuid && !lights.withSounds;
  const subtitleKeys = lights.withSounds
    ? { withGame: "settings.sounds.subtitleUnified", noGame: "settings.sounds.subtitleUnifiedNoGame" }
    : lights.isEnabled
      ? { withGame: "settings.sounds.subtitleWithLights", noGame: "settings.sounds.subtitleWithLightsNoGame" }
      : { withGame: "settings.sounds.subtitle", noGame: "settings.sounds.subtitleNoGame" };
  const isSoundsLoadError = (clips.isError && !clips.data) || (rulesQuery.isError && !rulesQuery.data);
  const isLoadError = isSoundsLoadError || lights.isLoadError;
  const ruleLimit = billing?.maxSoundRules ?? null;
  const atRuleLimit = ruleLimit !== null && totalRules >= ruleLimit;
  const isUploadLocked = billing?.customSounds === false;
  const [message, setMessage] = useState<SettingsMessage | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [clipActions, setClipActions] = useState<SoundClip | null>(null);
  const [ruleActions, setRuleActions] = useState<SoundRule | null>(null);
  const [playingGuid, setPlayingGuid] = useState<string | null>(null);
  const previewRef = useRef<{ guid: string; player: AudioPlayer } | null>(null);

  const values = useMemo(() => toSoundRulesDraft(rules), [rules]);
  const form = useForm<SoundRulesDraftFormValues>({
    resolver: zodResolver(soundRulesDraftFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });
  const order = useWatch({ control: form.control, name: "order" });
  const enabled = useWatch({ control: form.control, name: "enabled" });
  const orderedRules = useMemo(() => orderSoundRules(rules, order ?? []), [rules, order]);

  useEffect(
    () => () => {
      previewRef.current?.player.remove();
      previewRef.current = null;
    },
    [],
  );

  const refreshClips = () => void queryClient.invalidateQueries({ queryKey: ["sound-clips", orgId] });
  const fail = (text: string) => setMessage({ tone: "destructive", text });

  const upload = useMutation({
    mutationFn: uploadSoundClip,
    onSuccess: () => setMessage({ tone: "success", text: t("settings.sounds.library.uploaded") }),
    onError: (err: Error) => fail(err.message || t("settings.sounds.library.uploadFailed")),
    onSettled: refreshClips,
  });
  const removeRule = useMutation({
    mutationFn: deleteSoundRule,
    onSuccess: (latest) => {
      queryClient.setQueryData(soundRulesQueryOptions(orgId, gameGuid).queryKey, latest);
      void queryClient.invalidateQueries({ queryKey: ["sound-rules", orgId, "count"] });
    },
    onError: () => fail(t("settings.sounds.rules.saveFailed")),
  });
  const removeClip = useMutation({
    mutationFn: deleteSoundClip,
    onError: () => fail(t("settings.sounds.library.deleteFailed")),
    onSettled: () => {
      refreshClips();
      void queryClient.invalidateQueries({ queryKey: ["sound-rules", orgId] });
      void queryClient.invalidateQueries({ queryKey: ["led-rules", orgId] });
    },
  });

  const pickClip = async () => {
    setMessage(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: SOUND_CLIP_MIME_TYPES, copyToCacheDirectory: true });
      const asset = result.canceled ? null : result.assets[0];
      if (!asset) return;
      const mimeType = asset.mimeType ?? "";
      if (!SOUND_CLIP_MIME_TYPES.includes(mimeType)) {
        fail(t("settings.sounds.library.wrongType"));
        return;
      }
      if (asset.size != null && asset.size > SOUND_CLIP_MAX_BYTES) {
        fail(t("settings.sounds.library.tooLarge"));
        return;
      }
      const name = asset.name.replace(/\.[^.]+$/, "").slice(0, SOUND_CLIP_NAME_MAX_LENGTH) || t("settings.sounds.library.untitled");
      upload.mutate({ uri: asset.uri, fileName: asset.name, mimeType, name });
    } catch {
      fail(t("settings.sounds.library.pickFailed"));
    }
  };

  const togglePreview = (clip: SoundClip) => {
    const preview = previewRef.current;
    if (preview && preview.guid === clip.guid && isPlayerActive(preview.player)) {
      stopSound();
      setPlayingGuid(null);
      return;
    }
    stopSound();
    if (!clip.url) return;
    preview?.player.remove();
    const player = createClipPlayer(clip.url);
    player.addListener("playbackStatusUpdate", (status) => {
      if (status.didJustFinish) setPlayingGuid((current) => (current === clip.guid ? null : current));
    });
    previewRef.current = { guid: clip.guid, player };
    setPlayingGuid(clip.guid);
    playSoundExclusively(player);
  };

  const runClipAction = (action: string) => {
    const clip = clipActions;
    setClipActions(null);
    if (!clip) return;
    if (action === "preview") {
      togglePreview(clip);
    } else if (action === "rename") {
      router.push({ pathname: "/settings/sound-clip-name", params: { guid: clip.guid, name: clip.name } });
    } else if (action === "delete") {
      Alert.alert(t("settings.sounds.library.delete", { name: clip.name }), t("settings.sounds.library.deleteConfirm"), [
        { text: t("settings.sounds.ruleDialog.cancel"), style: "cancel" },
        { text: t("cardDetail.remove"), style: "destructive", onPress: () => removeClip.mutate(clip.guid) },
      ]);
    }
  };

  const runRuleAction = (action: string) => {
    const rule = ruleActions;
    setRuleActions(null);
    if (!rule) return;
    const index = orderedRules.findIndex((candidate) => candidate.guid === rule.guid);
    if (action === "edit") {
      router.push({ pathname: "/settings/sound-rule", params: { guid: rule.guid } });
    } else if (action === "move-up") {
      move(index, -1);
    } else if (action === "move-down") {
      move(index, 1);
    } else if (action === "delete") {
      Alert.alert(t("settings.sounds.rules.delete", { name: rule.name }), t("settings.sounds.rules.deleteConfirm"), [
        { text: t("settings.sounds.ruleDialog.cancel"), style: "cancel" },
        { text: t("cardDetail.remove"), style: "destructive", onPress: () => removeRule.mutate(rule.guid) },
      ]);
    }
  };

  const move = (index: number, offset: number) => {
    const next = orderedRules.map((rule) => rule.guid);
    const [moved] = next.splice(index, 1);
    next.splice(index + offset, 0, moved);
    form.setValue("order", next, { shouldDirty: true });
  };

  const submit = async (draft: SoundRulesDraftFormValues) => {
    if (!gameGuid) return;
    setSaveError(false);
    try {
      let latest = null;
      for (const rule of rules) {
        const next = draft.enabled[rule.guid];
        if (next === undefined || next === rule.isEnabled) continue;
        latest = await updateSoundRule(rule.guid, {
          name: rule.name,
          rules: rule.rules,
          clipGuid: rule.clipGuid,
          isEnabled: next,
        });
      }
      const nextOrder = orderSoundRules(rules, draft.order).map((rule) => rule.guid);
      if (nextOrder.some((guid, index) => guid !== rules[index]?.guid)) {
        latest = await reorderSoundRules(gameGuid, nextOrder);
      }
      if (latest) {
        queryClient.setQueryData(soundRulesQueryOptions(orgId, gameGuid).queryKey, latest);
        form.reset(toSoundRulesDraft(latest));
      } else {
        form.reset(draft);
      }
      setMessage({ tone: "success", text: t("settings.sounds.rules.saved") });
    } catch {
      setSaveError(true);
      void queryClient.invalidateQueries({ queryKey: ["sound-rules", orgId] });
    }
  };

  const clipName = (guid: string | null) => clips.data?.find((clip) => clip.guid === guid)?.name;

  const ruleActionsIndex = ruleActions ? orderedRules.findIndex((rule) => rule.guid === ruleActions.guid) : -1;

  return (
    <SettingsPage
      title={t(lights.isEnabled ? "settings.sections.soundsAndLights.title" : "settings.sections.sounds.title")}
      isLoading={clips.isLoading || rulesQuery.isLoading || (lights.isEnabled && lights.rulesQuery.isLoading)}
      isLoadError={isLoadError}
      isRetryingLoad={clips.isFetching || rulesQuery.isFetching || lights.rulesQuery.isFetching}
      onRetryLoad={() => {
        void clips.refetch();
        if (gameGuid) void rulesQuery.refetch();
        if (lights.isEnabled) void lights.rulesQuery.refetch();
      }}
      isDirty={(!isSoundsLoadError && form.formState.isDirty) || lights.isDirty}
      isSaving={form.formState.isSubmitting || lights.isSaving}
      saveError={saveError || lights.saveError}
      onSave={() =>
        void Promise.all([
          form.formState.isDirty ? form.handleSubmit(submit)() : null,
          lights.isDirty ? lights.save() : null,
        ])
      }
      onDiscard={() => {
        form.reset(values, DISCARD_RESET_OPTIONS);
        lights.discard();
      }}
    >
      <AppText size="sm" tone="secondary">
        {collection?.game
          ? t(subtitleKeys.withGame, { game: collection.game.name })
          : t(subtitleKeys.noGame)}
      </AppText>
      {message ? <Callout tone={message.tone} title={message.text} /> : null}

      {showsSoundRules ? (
        <>
          <SettingsSection title={t("settings.sounds.rules.heading")} description={t("settings.sounds.rules.description")}>
            {atRuleLimit && ruleLimit !== null ? (
              <Callout tone="info" title={t("settings.sounds.rules.limitReached", { count: ruleLimit })} />
            ) : null}
            {clips.data && clips.data.length === 0 ? (
              <Callout tone="info" title={t("settings.sounds.rules.needsClip")} />
            ) : null}
            {rulesQuery.data && orderedRules.length === 0 ? (
              <EmptyState icon="music" title={t("settings.sounds.rules.empty")} />
            ) : null}
            <ListGroup>
              {orderedRules.map((rule) => {
                const clip = clipName(rule.clipGuid);
                return (
                  <ListRow
                    key={rule.guid}
                    title={rule.name}
                    subtitle={clip ? t("settings.sounds.rules.plays", { clip }) : t("settings.sounds.rules.noClip")}
                    onPress={() => router.push({ pathname: "/settings/sound-rule", params: { guid: rule.guid } })}
                    onLongPress={() => setRuleActions(rule)}
                    longPressLabel={t("settings.sounds.rules.edit", { name: rule.name })}
                    rightIsInteractive
                    right={
                      <RuleEnabledSwitch
                        accessibilityLabel={`${t("settings.sounds.rules.enabled")}, ${rule.name}`}
                        value={enabled?.[rule.guid] ?? rule.isEnabled}
                        onValueChange={(value) => form.setValue(`enabled.${rule.guid}`, value, { shouldDirty: true })}
                      />
                    }
                  />
                );
              })}
              <ListRow
                icon="plus"
                title={t("settings.sounds.rules.add")}
                disabled={atRuleLimit || !clips.data?.length}
                onPress={() => router.push("/settings/sound-rule")}
              />
            </ListGroup>
          </SettingsSection>
        </>
      ) : null}

      {lights.isEnabled ? <LedRulesSettingsSections settings={lights} /> : null}

      <SettingsSection title={t("settings.sounds.library.heading")} description={t("settings.sounds.library.description")}>
        {clips.data && clips.data.length === 0 ? <EmptyState icon="music" title={t("settings.sounds.library.empty")} /> : null}
        <ListGroup>
          {(clips.data ?? []).map((clip) => {
            const isPlaying = playingGuid === clip.guid;
            const previewLabel = isPlaying
              ? t("settings.sounds.library.stop", { name: clip.name })
              : t("settings.sounds.library.play", { name: clip.name });
            return (
              <ListRow
                key={clip.guid}
                icon={isPlaying ? "stop" : "play"}
                title={clip.name}
                subtitle={[
                  clip.isSystem ? t("settings.sounds.library.builtIn") : null,
                  t("settings.sounds.library.size", { kb: Math.max(1, Math.round(clip.sizeBytes / 1024)) }),
                ]
                  .filter(Boolean)
                  .join(" · ")}
                disabled={clip.isSystem && !clip.url}
                onPress={clip.isSystem ? () => togglePreview(clip) : () => setClipActions(clip)}
                onLongPress={clip.isSystem ? undefined : () => setClipActions(clip)}
                longPressLabel={clip.isSystem ? undefined : previewLabel}
              />
            );
          })}
          <ListRow
            icon="upload"
            title={upload.isPending ? t("settings.sounds.library.uploading") : t("settings.sounds.library.upload")}
            subtitle={isUploadLocked ? t("settings.sounds.library.notInPlan") : undefined}
            subtitleNumberOfLines={3}
            disabled={isUploadLocked || upload.isPending}
            onPress={() => void pickClip()}
          />
        </ListGroup>
      </SettingsSection>

      <OptionSheet
        visible={!!clipActions}
        title={clipActions?.name ?? ""}
        options={[
          ...(clipActions?.url
            ? [
                {
                  value: "preview",
                  label:
                    playingGuid === clipActions.guid
                      ? t("settings.sounds.library.stop", { name: clipActions.name })
                      : t("settings.sounds.library.play", { name: clipActions.name }),
                },
              ]
            : []),
          { value: "rename", label: t("settings.sounds.library.rename", { name: clipActions?.name ?? "" }) },
          { value: "delete", label: t("settings.sounds.library.delete", { name: clipActions?.name ?? "" }) },
        ]}
        selected={[]}
        onSelect={runClipAction}
        onClose={() => setClipActions(null)}
      />
      <OptionSheet
        visible={!!ruleActions}
        title={ruleActions?.name ?? ""}
        options={[
          { value: "edit", label: t("settings.sounds.rules.edit", { name: ruleActions?.name ?? "" }) },
          ...(ruleActionsIndex > 0 ? [{ value: "move-up", label: t("settings.sounds.rules.moveUp") }] : []),
          ...(ruleActionsIndex >= 0 && ruleActionsIndex < orderedRules.length - 1
            ? [{ value: "move-down", label: t("settings.sounds.rules.moveDown") }]
            : []),
          { value: "delete", label: t("settings.sounds.rules.delete", { name: ruleActions?.name ?? "" }) },
        ]}
        selected={[]}
        onSelect={runRuleAction}
        onClose={() => setRuleActions(null)}
      />
    </SettingsPage>
  );
}
