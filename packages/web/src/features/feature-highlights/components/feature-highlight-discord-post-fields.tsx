import { Callout } from "@/components/callout";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  platformDiscordChannelsQueryOptions,
  platformDiscordGuildQueryOptions,
} from "@/features/admin/api/platform-discord-channels";
import { DiscordGuildSelect } from "@/features/admin/components/discord-guild-select";
import { DiscordChannelSelect } from "@/features/integrations/components/discord-channel-select";
import { DiscordRoleSelect } from "@/features/integrations/components/discord-role-select";
import type { FeatureHighlightFormValues } from "@/schemas/feature-highlights.schema";
import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function FeatureHighlightDiscordPostFields() {
  const { t } = useTranslation("admin");
  const idPrefix = useId();
  const {
    control,
    setValue,
    formState: { errors },
  } = useFormContext<FeatureHighlightFormValues>();
  const isPublished = useWatch({ control, name: "isPublished" });
  const postsToDiscord = useWatch({
    control,
    name: "discordPost.postsToDiscord",
  });
  const guildId = useWatch({ control, name: "discordPost.guildId" });
  const channelsQuery = useQuery({
    ...platformDiscordChannelsQueryOptions,
    enabled: postsToDiscord,
  });
  const guildQuery = useQuery(
    platformDiscordGuildQueryOptions(postsToDiscord ? guildId : null),
  );
  const guild = guildQuery.data ?? null;
  const isGuildLoading = guildQuery.isFetching;
  const discordPostErrors = errors.discordPost;

  function renderTargetFields() {
    if (channelsQuery.isLoading) {
      return (
        <div className="grid gap-3 sm:grid-cols-3 md:gap-2">
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </div>
      );
    }
    if (channelsQuery.isError || !channelsQuery.data) {
      return (
        <LoadErrorCallout
          message={t("featureHighlights.form.discord.loadFailed")}
          onRetry={() => void channelsQuery.refetch()}
        />
      );
    }
    const discordChannels = channelsQuery.data;
    if (!discordChannels.botReachable) {
      return (
        <Callout variant="warning">{t("discordChannels.botUnreachable")}</Callout>
      );
    }
    return (
      <div className="grid gap-3 sm:grid-cols-3 md:gap-2">
        <Field data-invalid={!!discordPostErrors?.guildId}>
          <FieldLabel htmlFor={`${idPrefix}-discord-server`}>
            {t("discordChannels.server")}
          </FieldLabel>
          <Controller
            control={control}
            name="discordPost.guildId"
            render={({ field }) => (
              <DiscordGuildSelect
                id={`${idPrefix}-discord-server`}
                value={field.value}
                guilds={discordChannels.guilds}
                emptyLabel={t("discordChannels.noServer")}
                onChange={(next) => {
                  field.onChange(next);
                  setValue("discordPost.channelId", null, {
                    shouldDirty: true,
                  });
                  setValue("discordPost.roleId", null, { shouldDirty: true });
                }}
              />
            )}
          />
          <FieldError errors={[discordPostErrors?.guildId]} />
        </Field>
        <Field data-invalid={!!discordPostErrors?.channelId}>
          <Label>{t("discordChannels.channel")}</Label>
          <Controller
            control={control}
            name="discordPost.channelId"
            render={({ field }) => (
              <DiscordChannelSelect
                aria-label={t("discordChannels.channel")}
                value={field.value}
                channels={guild?.channels ?? []}
                emptyLabel={
                  isGuildLoading
                    ? t("discordChannels.loadingChannels")
                    : t("discordChannels.noChannel")
                }
                disabled={!guild || isGuildLoading}
                onChange={field.onChange}
              />
            )}
          />
          <FieldError errors={[discordPostErrors?.channelId]} />
        </Field>
        <Field>
          <Label>{t("featureHighlights.form.discord.pingRole")}</Label>
          <Controller
            control={control}
            name="discordPost.roleId"
            render={({ field }) => (
              <DiscordRoleSelect
                aria-label={t("featureHighlights.form.discord.pingRole")}
                value={field.value}
                roles={guild?.roles ?? []}
                disabled={!guild || isGuildLoading}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 md:gap-2">
      <Field orientation="horizontal">
        <FieldLabel htmlFor={`${idPrefix}-post-to-discord`}>
          {t("featureHighlights.form.discord.postToDiscord")}
        </FieldLabel>
        <Controller
          control={control}
          name="discordPost.postsToDiscord"
          render={({ field }) => (
            <Switch
              id={`${idPrefix}-post-to-discord`}
              checked={field.value}
              disabled={!isPublished}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </Field>
      <p className="text-xs text-foreground/70">
        {isPublished
          ? t("featureHighlights.form.discord.hint")
          : t("featureHighlights.form.discord.publishFirst")}
      </p>
      {postsToDiscord && renderTargetFields()}
    </div>
  );
}
