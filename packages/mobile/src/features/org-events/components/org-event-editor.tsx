import { zodResolver } from "@hookform/resolvers/zod";
import {
  ORG_EVENT_DESCRIPTION_MAX_LENGTH,
  ORG_EVENT_LOCATION_MAX_LENGTH,
  ORG_EVENT_KINDS,
  ORG_EVENT_MAX_DAYS,
  ORG_EVENT_REPEATS,
  ORG_EVENT_TITLE_MAX_LENGTH,
  ORG_PROFILE_LINK_URL_MAX_LENGTH,
  addCalendarDays,
  deviceTimeZone,
  hasOrgEventField,
  orgEventFormSchema,
  orgEventToFormValues,
  type OrgEventFormValues,
  type OrgEventInput,
  type OrgEventKind,
  type OrgEventRepeats,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { DayField } from "@/components/ui/day-field";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SelectField } from "@/components/ui/select-field";
import { SwitchRow } from "@/components/ui/switch-row";
import { TextField } from "@/components/ui/text-field";
import { TimeField } from "@/components/ui/time-field";
import { orgEventsQueryOptions, saveOrgEvent } from "@/features/org-events/api/org-events";
import { OrgEventKindFields } from "@/features/org-events/components/org-event-kind-fields";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { useActiveOrgId } from "@/hooks/use-org";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import {
  ORG_EVENT_DEFAULT_END_TIME,
  ORG_EVENT_DEFAULT_REPEAT_DAYS,
  ORG_EVENT_DEFAULT_START_TIME,
} from "@/lib/constants/org-events";
import { isoDayFromDate } from "@/lib/dates";
import { errorMessageWithReason } from "@/lib/error-reason";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { OrgEventEditorProps } from "@/lib/interfaces/org-events";

export function OrgEventEditor({ eventGuid, day }: OrgEventEditorProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const eventsOptions = orgEventsQueryOptions(useActiveOrgId(), true);
  const events = useQuery(eventsOptions);
  const event = events.data?.find((candidate) => candidate.guid === eventGuid) ?? null;
  const [defaults] = useState(() => ({ day: day ?? isoDayFromDate(new Date()), timeZone: deviceTimeZone() }));
  const savedValues = useMemo(() => orgEventToFormValues(event, defaults), [event, defaults]);
  const { control, setValue, reset, handleSubmit, formState } = useForm<OrgEventFormValues, unknown, OrgEventInput>({
    resolver: zodResolver(orgEventFormSchema),
    defaultValues: savedValues,
    values: savedValues,
    resetOptions: { keepDirtyValues: true },
  });
  const [isKindOpen, setIsKindOpen] = useState(false);
  const [isRepeatsOpen, setIsRepeatsOpen] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const { kind, endsOn, startsOn, startTime, endTime, repeats, repeatsUntil, timeZone } = useWatch({ control }) as OrgEventFormValues;
  const repeatsLabel = (option: OrgEventRepeats) => t(`settings.orgEvents.repeats.${option}`);
  const allowsSeveralDays = hasOrgEventField(kind, "endsOn");
  const lastsSeveralDays = allowsSeveralDays && endsOn > startsOn;
  const change = (name: "startsOn" | "endsOn" | "startTime" | "endTime" | "repeatsUntil", value: string) =>
    setValue(name, value, { shouldDirty: true, shouldValidate: formState.isSubmitted });

  const save = useMutation({
    mutationFn: (input: OrgEventInput) => saveOrgEvent(eventGuid, input),
    onSuccess: (saved) => {
      setHasSaved(true);
      queryClient.setQueryData(eventsOptions.queryKey, saved);
    },
  });

  useEffect(() => {
    if (hasSaved) router.back();
  }, [hasSaved]);

  return (
    <SettingsPage
      title={t(eventGuid ? "settings.orgEvents.editTitle" : "settings.orgEvents.addTitle")}
      isLoading={!events.data && !events.isError}
      isLoadError={(!events.data && events.isError) || (!!events.data && !!eventGuid && !event && !hasSaved)}
      isRetryingLoad={events.isFetching}
      onRetryLoad={() => void events.refetch()}
      isDirty={formState.isDirty}
      isSaveBarVisible={!hasSaved && (formState.isDirty || !eventGuid)}
      isSaving={save.isPending}
      isLeavingWithoutGuard={hasSaved}
      saveError={save.isError}
      saveErrorMessage={errorMessageWithReason(t("settings.orgEvents.saveFailed"), save.error, t)}
      onSave={() => void handleSubmit((input) => save.mutate(input))()}
      onDiscard={() => {
        save.reset();
        reset(savedValues, DISCARD_RESET_OPTIONS);
      }}
      onSaveBarDiscard={eventGuid || formState.isDirty ? undefined : () => router.back()}
    >
      {event && event.repeats !== "none" ? (
        <AppText size="sm" tone="secondary">
          {t("settings.orgEvents.seriesDescription")}
        </AppText>
      ) : null}
      <SelectField
        label={t("settings.orgEvents.kindLabel")}
        value={t(`settings.orgEvents.kinds.${kind}`)}
        placeholder={t("settings.orgEvents.kindLabel")}
        onPress={() => setIsKindOpen(true)}
      />
      <Controller
        control={control}
        name="title"
        render={({ field, fieldState }) => (
          <TextField
            label={t("settings.orgEvents.titleLabel")}
            placeholder={t(
              kind === "convention"
                ? "settings.orgEvents.conventionTitlePlaceholder"
                : "settings.orgEvents.titlePlaceholder",
            )}
            value={field.value}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            maxLength={ORG_EVENT_TITLE_MAX_LENGTH}
            returnKeyType="done"
            error={translateFormErrorMessage(t, fieldState.error?.message)}
          />
        )}
      />
      <DayField label={t("settings.orgEvents.dayLabel")} day={startsOn} onChange={(day) => change("startsOn", day)} />
      {allowsSeveralDays ? (
        <>
          <SwitchRow
            title={t("settings.orgEvents.addLastDay")}
            value={!!endsOn}
            onValueChange={(hasLastDay) => change("endsOn", hasLastDay ? addCalendarDays(startsOn, 1) : "")}
          />
          {endsOn ? (
            <DayField
              label={t("settings.orgEvents.lastDayLabel")}
              day={endsOn}
              minimumDay={startsOn}
              maximumDay={addCalendarDays(startsOn, ORG_EVENT_MAX_DAYS - 1)}
              onChange={(day) => change("endsOn", day)}
            />
          ) : null}
          {formState.errors.endsOn ? (
            <Callout
              tone="destructive"
              title={translateFormErrorMessage(t, formState.errors.endsOn.message) ?? ""}
            />
          ) : null}
        </>
      ) : null}
      <SwitchRow
        title={t("settings.orgEvents.allDayLabel")}
        value={!startTime}
        onValueChange={(isAllDay) => {
          change("endTime", "");
          change("startTime", isAllDay ? "" : ORG_EVENT_DEFAULT_START_TIME);
        }}
      />
      {startTime ? (
        <>
          <TimeField
            label={t("settings.orgEvents.startLabel")}
            time={startTime}
            onChange={(time) => change("startTime", time)}
          />
          <SwitchRow
            title={t("settings.orgEvents.addEnd")}
            value={!!endTime}
            onValueChange={(hasEnd) => change("endTime", hasEnd ? ORG_EVENT_DEFAULT_END_TIME : "")}
          />
          {endTime ? (
            <TimeField
              label={t("settings.orgEvents.endLabel")}
              time={endTime}
              onChange={(time) => change("endTime", time)}
            />
          ) : null}
          <AppText size="xs" tone="secondary">
            {t(lastsSeveralDays ? "settings.orgEvents.dailyTimesHint" : "settings.orgEvents.timesHint", { place: (timeZone.split("/").pop() ?? timeZone).replaceAll("_", " ") })}
          </AppText>
        </>
      ) : null}
      {lastsSeveralDays ? null : (
        <SelectField
          label={t("settings.orgEvents.repeatsLabel")}
          value={repeatsLabel(repeats)}
          placeholder={t("settings.orgEvents.repeatsLabel")}
          onPress={() => setIsRepeatsOpen(true)}
        />
      )}
      {repeats !== "none" && !lastsSeveralDays ? (
        <>
          <SwitchRow
            title={t("settings.orgEvents.addLastDate")}
            value={!!repeatsUntil}
            onValueChange={(hasLastDate) =>
              change("repeatsUntil", hasLastDate ? addCalendarDays(startsOn, ORG_EVENT_DEFAULT_REPEAT_DAYS) : "")
            }
          />
          {repeatsUntil ? (
            <DayField
              label={t("settings.orgEvents.repeatsUntilLabel")}
              day={repeatsUntil}
              minimumDay={startsOn}
              onChange={(day) => change("repeatsUntil", day)}
            />
          ) : null}
          {formState.errors.repeatsUntil ? (
            <Callout
              tone="destructive"
              title={translateFormErrorMessage(t, formState.errors.repeatsUntil.message) ?? ""}
            />
          ) : null}
        </>
      ) : null}
      <OrgEventKindFields control={control} />
      <Controller
        control={control}
        name="location"
        render={({ field, fieldState }) => (
          <TextField
            label={t("settings.orgEvents.locationLabel")}
            placeholder={
              kind === "convention" ? t("settings.orgEvents.conventionLocationPlaceholder") : undefined
            }
            value={field.value}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            maxLength={ORG_EVENT_LOCATION_MAX_LENGTH}
            returnKeyType="done"
            error={translateFormErrorMessage(t, fieldState.error?.message)}
          />
        )}
      />
      <Controller
        control={control}
        name="url"
        render={({ field, fieldState }) => (
          <TextField
            label={t("settings.orgEvents.urlLabel")}
            placeholder={t("settings.orgEvents.urlPlaceholder")}
            value={field.value}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            maxLength={ORG_PROFILE_LINK_URL_MAX_LENGTH}
            returnKeyType="done"
            error={translateFormErrorMessage(t, fieldState.error?.message)}
          />
        )}
      />
      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => (
          <TextField
            label={t("settings.orgEvents.descriptionLabel")}
            placeholder={t("settings.orgEvents.descriptionPlaceholder")}
            value={field.value}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            multiline
            autoCapitalize="sentences"
            maxLength={ORG_EVENT_DESCRIPTION_MAX_LENGTH}
            error={translateFormErrorMessage(t, fieldState.error?.message)}
          />
        )}
      />
      <OptionSheet
        visible={isKindOpen}
        title={t("settings.orgEvents.kindLabel")}
        options={ORG_EVENT_KINDS.map((option) => ({ value: option, label: t(`settings.orgEvents.kinds.${option}`) }))}
        selected={[kind]}
        onSelect={(value) => {
          setIsKindOpen(false);
          setValue("kind", value as OrgEventKind, { shouldDirty: true });
        }}
        onClose={() => setIsKindOpen(false)}
      />
      <OptionSheet
        visible={isRepeatsOpen}
        title={t("settings.orgEvents.repeatsLabel")}
        options={ORG_EVENT_REPEATS.map((option) => ({ value: option, label: repeatsLabel(option) }))}
        selected={[repeats]}
        onSelect={(value) => {
          setIsRepeatsOpen(false);
          setValue("repeats", value as OrgEventRepeats, { shouldDirty: true });
          if (value === "none") change("repeatsUntil", "");
        }}
        onClose={() => setIsRepeatsOpen(false)}
      />
    </SettingsPage>
  );
}
