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
import { ShortLinkDomainDefaultsFields } from "@/features/admin/components/short-link-domain-defaults-fields";
import { DataSectionSwitches } from "@/features/admin/components/data-section-switches";
import { MatchConfidenceField } from "@/features/admin/components/match-confidence-field";
import { VisionWorkLocationFields } from "@/features/admin/components/vision-work-location-fields";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { SHARE_LINK_LENGTH_OPTION_FIELDS, STORAGE_LOCATIONS_PER_ORG_MAX } from "@magic-vault/shared";
import { IconRestore } from "@tabler/icons-react";
import { useId } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function AppSettingsManager() {
  const { t } = useTranslation("admin");
  const idPrefix = useId();
  const {
    form,
    isLoading,
    isError,
    refetch,
    save,
    restoreDefaults,
    shortLinkBaseUrls,
    savedDataSections,
  } = useAppSettingsDraft();
  const showsShortLinkDomains =
    useFeatureFlag("shortLinkDomainChoice") && shortLinkBaseUrls.length > 1;
  const showsDataSectionSwitches = useFeatureFlag("dataSectionSwitches");
  const showsVisionWorkLocations = useFeatureFlag("clientVisionWork");
  const showsMatchConfidenceSetting = useFeatureFlag("matchConfidenceSetting");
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
            fields: SHARE_LINK_LENGTH_OPTION_FIELDS.length,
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
        {SHARE_LINK_LENGTH_OPTION_FIELDS.map(({ name, copyKey, maxValue, maxOptions }) => {
          const id = `${idPrefix}-${name}`;
          const hintId = `${id}-hint`;
          const error = errors[name];
          return (
            <Field key={name} data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor={id}>
                {t(`shareLinkLengths.fields.${copyKey}.label`)}
              </FieldLabel>
              <Input
                id={id}
                inputMode="numeric"
                className="max-w-60"
                aria-invalid={!!error}
                aria-describedby={hintId}
                {...form.register(name)}
              />
              <FieldDescription id={hintId}>
                {t(`shareLinkLengths.fields.${copyKey}.description`, {
                  maxOptions,
                  max: maxValue,
                })}
              </FieldDescription>
              {error && <FieldError errors={[error]} />}
            </Field>
          );
        })}
      </SettingsSection>
      {showsShortLinkDomains && (
        <ShortLinkDomainDefaultsFields
          form={form}
          shortLinkBaseUrls={shortLinkBaseUrls}
          onRestoreDefaults={() => restoreDefaults("shortLinkDomains")}
        />
      )}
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
      {showsDataSectionSwitches && (
        <DataSectionSwitches
          form={form}
          savedDataSections={savedDataSections}
          onRestoreDefaults={() => restoreDefaults("dataSections")}
        />
      )}
      {showsVisionWorkLocations && (
        <VisionWorkLocationFields
          form={form}
          onRestoreDefaults={() => restoreDefaults("visionWork")}
        />
      )}
      {showsMatchConfidenceSetting && (
        <MatchConfidenceField
          form={form}
          onRestoreDefaults={() => restoreDefaults("matchConfidence")}
        />
      )}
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
