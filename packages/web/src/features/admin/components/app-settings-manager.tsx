import { LoadErrorCallout } from "@/components/load-error-callout";
import { SaveBar } from "@/components/save-bar";
import { SettingsSection } from "@/components/settings-section";
import { SettingsSectionsSkeleton } from "@/components/settings-section-skeleton";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useAppSettingsDraft } from "@/features/admin/api/use-app-settings-draft";
import { SHARE_LINK_HOURS_FIELDS } from "@/lib/constants/admin";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import {
  MONITOR_LINK_EXPIRY_DAYS_MAX,
  MONITOR_LINK_EXPIRY_OPTIONS_MAX,
  SHARE_LINK_HOURS_MAX,
  STORAGE_LOCATIONS_PER_ORG_MAX,
} from "@magic-vault/shared";
import { IconRestore } from "@tabler/icons-react";
import { useId } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function AppSettingsManager() {
  const { t } = useTranslation("admin");
  const idPrefix = useId();
  const { form, isLoading, isError, refetch, save, restoreDefaults } = useAppSettingsDraft();
  const { isDirty, isSubmitting, errors } = form.formState;

  if (isError) {
    return (
      <SettingsSection heading={t("appSettings.heading")}>
        <LoadErrorCallout
          message={t("appSettings.loadFailed")}
          onRetry={() => void refetch()}
        />
      </SettingsSection>
    );
  }

  if (isLoading) {
    return (
      <SettingsSectionsSkeleton
        sections={[
          {
            fields: SHARE_LINK_HOURS_FIELDS.length + 1,
            hasAction: true,
            hasFieldDescriptions: true,
            controlClassName: "max-w-40",
          },
          {
            fields: 1,
            hasAction: true,
            hasFieldDescriptions: true,
            controlClassName: "max-w-40",
          },
        ]}
      />
    );
  }

  const daysId = `${idPrefix}-monitor-days`;
  const daysHintId = `${daysId}-hint`;
  const storageLimitId = `${idPrefix}-storage-locations-per-org`;
  const storageLimitHintId = `${storageLimitId}-hint`;

  return (
    <>
      <SettingsSection
        heading={t("shareLinkLengths.heading")}
        description={t("shareLinkLengths.description")}
        action={
          <Button type="button" variant="outline" onClick={() => restoreDefaults("shareLinks")}>
            <IconRestore />
            {t("appSettings.restoreDefaults")}
          </Button>
        }
      >
        {SHARE_LINK_HOURS_FIELDS.map((name) => {
          const id = `${idPrefix}-${name}`;
          const hintId = `${id}-hint`;
          const error = errors[name];
          return (
            <Controller
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <Field data-invalid={error ? true : undefined}>
                  <FieldLabel htmlFor={id}>
                    {t(`shareLinkLengths.fields.${name}.label`)}
                  </FieldLabel>
                  <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={SHARE_LINK_HOURS_MAX}
                    className="max-w-40"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={Number.isNaN(field.value) ? "" : field.value}
                    onChange={(event) => field.onChange(event.target.valueAsNumber)}
                    aria-invalid={!!error}
                    aria-describedby={hintId}
                  />
                  <FieldDescription id={hintId}>
                    {t(`shareLinkLengths.fields.${name}.description`, {
                      max: SHARE_LINK_HOURS_MAX,
                    })}
                  </FieldDescription>
                  {error && <FieldError errors={[error]} />}
                </Field>
              )}
            />
          );
        })}
        <Field data-invalid={errors.monitorLinkExpiryDaysText ? true : undefined}>
          <FieldLabel htmlFor={daysId}>
            {t("shareLinkLengths.fields.monitorLinkExpiryDays.label")}
          </FieldLabel>
          <Input
            id={daysId}
            inputMode="numeric"
            className="max-w-60"
            aria-invalid={!!errors.monitorLinkExpiryDaysText}
            aria-describedby={daysHintId}
            {...form.register("monitorLinkExpiryDaysText")}
          />
          <FieldDescription id={daysHintId}>
            {t("shareLinkLengths.fields.monitorLinkExpiryDays.description", {
              maxOptions: MONITOR_LINK_EXPIRY_OPTIONS_MAX,
              maxDays: MONITOR_LINK_EXPIRY_DAYS_MAX,
            })}
          </FieldDescription>
          {errors.monitorLinkExpiryDaysText && (
            <FieldError errors={[errors.monitorLinkExpiryDaysText]} />
          )}
        </Field>
      </SettingsSection>
      <SettingsSection
        heading={t("appLimits.heading")}
        description={t("appLimits.description")}
        action={
          <Button type="button" variant="outline" onClick={() => restoreDefaults("limits")}>
            <IconRestore />
            {t("appSettings.restoreDefaults")}
          </Button>
        }
      >
        <Controller
          control={form.control}
          name="storageLocationsPerOrg"
          render={({ field }) => (
            <Field data-invalid={errors.storageLocationsPerOrg ? true : undefined}>
              <FieldLabel htmlFor={storageLimitId}>
                {t("appLimits.fields.storageLocationsPerOrg.label")}
              </FieldLabel>
              <Input
                id={storageLimitId}
                type="number"
                inputMode="numeric"
                min={1}
                max={STORAGE_LOCATIONS_PER_ORG_MAX}
                className="max-w-40"
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={Number.isNaN(field.value) ? "" : field.value}
                onChange={(event) => field.onChange(event.target.valueAsNumber)}
                aria-invalid={!!errors.storageLocationsPerOrg}
                aria-describedby={storageLimitHintId}
              />
              <FieldDescription id={storageLimitHintId}>
                {t("appLimits.fields.storageLocationsPerOrg.description", {
                  max: STORAGE_LOCATIONS_PER_ORG_MAX,
                })}
              </FieldDescription>
              {errors.storageLocationsPerOrg && (
                <FieldError errors={[errors.storageLocationsPerOrg]} />
              )}
            </Field>
          )}
        />
      </SettingsSection>
      <SaveBar
        show={isDirty}
        onSave={() => void save()}
        isSaving={isSubmitting}
        onDiscard={() => form.reset(undefined, DISCARD_RESET_OPTIONS)}
      />
      <UnsavedChangesGuard isDirty={isDirty} />
    </>
  );
}
