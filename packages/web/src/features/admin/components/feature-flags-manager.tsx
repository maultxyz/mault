import { Callout } from "@/components/callout";
import { EmptyState } from "@/components/empty-state";
import { ListSearchInput } from "@/components/list-search-input";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { SaveBar } from "@/components/save-bar";
import { SettingsGroupCard } from "@/components/settings-group-card";
import { SettingsSection } from "@/components/settings-section";
import { SettingsSectionsSkeleton } from "@/components/settings-section-skeleton";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { ViewTabs } from "@/components/view-tabs";
import { useFeatureFlagsDraft } from "@/features/admin/api/use-feature-flags-draft";
import { FeatureFlagRemovalReport } from "@/features/admin/components/feature-flag-removal-report";
import { daysSinceRolloutChange } from "@/features/admin/lib/feature-flag-age";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useRole } from "@/hooks/use-role";
import {
  ALL_FEATURE_FLAG_ROLLOUTS,
  FEATURE_FLAG_ROLLOUT_FILTERS,
  FEATURE_FLAG_VIEWS,
} from "@/lib/constants/admin";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import type { FeatureFlagRolloutFilter, FeatureFlagView } from "@/lib/interfaces/admin";
import { FEATURE_FLAG_KEYS, FEATURE_FLAG_ROLLOUTS } from "@magic-vault/shared";
import { useId, useState } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function FeatureFlagsManager() {
  const { t } = useTranslation("admin");
  const idPrefix = useId();
  const { form, rolloutChangedAt, isLoading, isError, refetch, save } = useFeatureFlagsDraft();
  const [now] = useState(() => Date.now());
  const { isDirty, isSubmitting } = form.formState;
  const flags = useWatch({ control: form.control, name: "flags" });
  const heading = t("featureFlags.heading");
  const { isAdmin } = useRole();
  const isMobile = useIsMobile();
  const [view, setView] = useState<FeatureFlagView>("flags");
  const [searchInput, setSearchInput] = useState("");
  const [rolloutFilter, setRolloutFilter] = useState<FeatureFlagRolloutFilter>(
    ALL_FEATURE_FLAG_ROLLOUTS,
  );
  const savedFlags = form.formState.defaultValues?.flags;
  const savedRolloutOf = (key: (typeof FEATURE_FLAG_KEYS)[number]) =>
    savedFlags?.[key]?.rollout ?? "off";
  const rolloutAgeText = (key: (typeof FEATURE_FLAG_KEYS)[number]) => {
    const rollout = t(`featureFlags.rollouts.${savedRolloutOf(key)}`);
    const days = daysSinceRolloutChange(rolloutChangedAt, key, now);
    if (days === null) return t("featureFlags.rolloutAge.untracked", { rollout });
    return days === 0
      ? t("featureFlags.rolloutAge.today", { rollout })
      : t("featureFlags.rolloutAge.days", { rollout, count: days });
  };
  const flagCountFor = (filter: FeatureFlagRolloutFilter) =>
    filter === ALL_FEATURE_FLAG_ROLLOUTS
      ? FEATURE_FLAG_KEYS.length
      : FEATURE_FLAG_KEYS.filter((key) => savedRolloutOf(key) === filter).length;
  const search = searchInput.trim().toLowerCase();
  const visibleKeys = FEATURE_FLAG_KEYS.filter(
    (key) =>
      (rolloutFilter === ALL_FEATURE_FLAG_ROLLOUTS || savedRolloutOf(key) === rolloutFilter) &&
      (!search ||
        [key, t(`featureFlags.flags.${key}.name`), t(`featureFlags.flags.${key}.description`)].some(
          (text) => text.toLowerCase().includes(search),
        )),
  );

  if (isError) {
    return (
      <SettingsGroupCard>
        <SettingsSection heading={heading}>
          <LoadErrorCallout message={t("featureFlags.loadFailed")} onRetry={() => void refetch()} />
        </SettingsSection>
      </SettingsGroupCard>
    );
  }

  if (isLoading) {
    return (
      <SettingsGroupCard>
        <SettingsSectionsSkeleton
          sections={FEATURE_FLAG_KEYS.map(() => ({ fields: 0, hasAction: true }))}
        />
      </SettingsGroupCard>
    );
  }

  return (
    <>
      <ViewTabs
        items={FEATURE_FLAG_VIEWS.map((key) => ({ key, label: t(`featureFlags.views.${key}`) }))}
        value={view}
        onChange={setView}
        label={t("featureFlags.views.label")}
      />
      <SettingsGroupCard>
        {view === "removal" ? (
          <FeatureFlagRemovalReport
            savedRolloutOf={savedRolloutOf}
            rolloutChangedAt={rolloutChangedAt}
            now={now}
          />
        ) : (
          <>
            <SettingsSection heading={t("featureFlags.listHeading")} description={t("featureFlags.description")}>
              <ListSearchInput
                value={searchInput}
                onChange={setSearchInput}
                placeholder={t("featureFlags.searchPlaceholder")}
              />
              <ResponsiveSegmented
                label={t("featureFlags.rolloutFilter.label")}
                items={FEATURE_FLAG_ROLLOUT_FILTERS.map((filter) => ({
                  key: filter,
                  label: t("featureFlags.rolloutFilter.option", {
                    label:
                      filter === ALL_FEATURE_FLAG_ROLLOUTS
                        ? t("featureFlags.rolloutFilter.all")
                        : t(`featureFlags.rollouts.${filter}`),
                    count: flagCountFor(filter),
                  }),
                }))}
                value={rolloutFilter}
                onChange={setRolloutFilter}
              />
              {!isAdmin && <Callout>{t("featureFlags.readOnlyNote")}</Callout>}
            </SettingsSection>
            {visibleKeys.length === 0 && <EmptyState title={t("featureFlags.noMatches")} />}
            {visibleKeys.map((key) => {
              const organizationsId = `${idPrefix}-${key}-organizations`;
              const organizationsHintId = `${organizationsId}-hint`;
              const rollout = flags?.[key]?.rollout ?? "off";
              if (!isAdmin) {
                const organizationIds = (flags?.[key]?.organizationIdsText ?? "")
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean);
                return (
                  <SettingsSection
                    key={key}
                    heading={t(`featureFlags.flags.${key}.name`)}
                    description={t(`featureFlags.flags.${key}.description`)}
                  >
                    <p className="text-sm font-medium">{t(`featureFlags.rollouts.${rollout}`)}</p>
                    <p className="text-xs text-foreground/70">{t(`featureFlags.rolloutHints.${rollout}`)}</p>
                    <p className="text-xs text-foreground/70">{rolloutAgeText(key)}</p>
                    {rollout === "organizations" && (
                      <div className="flex flex-col gap-1">
                        <h3 className="text-sm font-medium">{t("featureFlags.organizations.label")}</h3>
                        {organizationIds.length > 0 ? (
                          <ul className="flex flex-col gap-0.5 font-mono text-xs">
                            {organizationIds.map((organizationId) => (
                              <li key={organizationId}>{organizationId}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-foreground/70">{t("featureFlags.organizations.none")}</p>
                        )}
                      </div>
                    )}
                  </SettingsSection>
                );
              }
              const rolloutChoice = (
                <Controller
                  control={form.control}
                  name={`flags.${key}.rollout`}
                  render={({ field }) => (
                    <ResponsiveSegmented
                      label={t("featureFlags.rolloutLabel", { name: t(`featureFlags.flags.${key}.name`) })}
                      items={FEATURE_FLAG_ROLLOUTS.map((rollout) => ({
                        key: rollout,
                        label: t(`featureFlags.rollouts.${rollout}`),
                      }))}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              );
              return (
                <SettingsSection
                  key={key}
                  heading={t(`featureFlags.flags.${key}.name`)}
                  description={t(`featureFlags.flags.${key}.description`)}
                  action={isMobile ? undefined : rolloutChoice}
                >
                  {isMobile && rolloutChoice}
                  <p className="text-xs text-foreground/70">
                    {t(`featureFlags.rolloutHints.${rollout}`)} {rolloutAgeText(key)}
                  </p>
                  {rollout === "organizations" && (
                    <Field>
                      <FieldLabel htmlFor={organizationsId}>{t("featureFlags.organizations.label")}</FieldLabel>
                      <Textarea
                        id={organizationsId}
                        rows={4}
                        className="max-w-xl font-mono"
                        aria-describedby={organizationsHintId}
                        {...form.register(`flags.${key}.organizationIdsText`)}
                      />
                      <FieldDescription id={organizationsHintId}>
                        {t("featureFlags.organizations.description")}
                      </FieldDescription>
                    </Field>
                  )}
                </SettingsSection>
              );
            })}
          </>
        )}
      </SettingsGroupCard>
      <SaveBar
        show={isAdmin && isDirty}
        onSave={() => void save()}
        isSaving={isSubmitting}
        onDiscard={() => form.reset(undefined, DISCARD_RESET_OPTIONS)}
      />
      <UnsavedChangesGuard isDirty={isDirty} />
    </>
  );
}
