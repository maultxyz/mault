import { Callout } from "@/components/callout";
import { EmptyState } from "@/components/empty-state";
import { ListSearchInput } from "@/components/list-search-input";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { SaveBar } from "@/components/save-bar";
import { SettingsGroupCard } from "@/components/settings-group-card";
import { SettingsHeaderTabs } from "@/components/settings-header-tabs";
import { SettingsSection } from "@/components/settings-section";
import { Skeleton } from "@/components/ui/skeleton";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useFeatureFlagsDraft } from "@/features/admin/api/use-feature-flags-draft";
import { FeatureFlagRemovalReport } from "@/features/admin/components/feature-flag-removal-report";
import { FeatureFlagsTable } from "@/features/admin/components/feature-flags-table";
import { useSettingsTab } from "@/hooks/use-settings-tab";
import { useRole } from "@/hooks/use-role";
import {
  ALL_FEATURE_FLAG_ROLLOUTS,
  FEATURE_FLAG_ROLLOUT_FILTERS,
  FEATURE_FLAG_SKELETON_ROW_COUNT,
  FEATURE_FLAG_VIEWS,
} from "@/lib/constants/admin";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import type { FeatureFlagRolloutFilter } from "@/lib/interfaces/admin";
import { FEATURE_FLAG_KEYS } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function FeatureFlagsManager() {
  const { t } = useTranslation("admin");
  const { form, rolloutChangedAt, isLoading, isError, refetch, save } = useFeatureFlagsDraft();
  const [now] = useState(() => Date.now());
  const { isDirty, isSubmitting } = form.formState;
  const heading = t("featureFlags.heading");
  const { isAdmin } = useRole();
  const [view, setView] = useSettingsTab(FEATURE_FLAG_VIEWS);
  const [searchInput, setSearchInput] = useState("");
  const [rolloutFilter, setRolloutFilter] = useState<FeatureFlagRolloutFilter>(
    ALL_FEATURE_FLAG_ROLLOUTS,
  );
  const savedFlags = form.formState.defaultValues?.flags;
  const savedRolloutOf = (key: (typeof FEATURE_FLAG_KEYS)[number]) =>
    savedFlags?.[key]?.rollout ?? "off";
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
      <div className="flex flex-col divide-y divide-border rounded-card border bg-card">
        {Array.from({ length: FEATURE_FLAG_SKELETON_ROW_COUNT }, (_, index) => (
          <div key={index} className="flex items-center gap-3 px-2 py-2">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-3/4" />
            </div>
            <Skeleton className="h-7 w-40 rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <SettingsHeaderTabs
        items={FEATURE_FLAG_VIEWS.map((key) => ({ key, label: t(`featureFlags.views.${key}`) }))}
        value={view}
        onChange={setView}
        label={t("featureFlags.views.label")}
      />
      {view === "removal" ? (
        <SettingsGroupCard>
          <FeatureFlagRemovalReport
            savedRolloutOf={savedRolloutOf}
            rolloutChangedAt={rolloutChangedAt}
            now={now}
          />
        </SettingsGroupCard>
      ) : (
        <>
          <SettingsGroupCard>
            <SettingsSection heading={t("featureFlags.listHeading")} description={t("featureFlags.description")}>
              {!isAdmin && <Callout>{t("featureFlags.readOnlyNote")}</Callout>}
            </SettingsSection>
          </SettingsGroupCard>
          <div className="sticky top-(--settings-header-height,0px) z-10 -mx-3 -my-2 flex flex-wrap items-center gap-2 bg-background px-3 py-2">
            <div className="min-w-60 flex-1">
              <ListSearchInput
                value={searchInput}
                onChange={setSearchInput}
                placeholder={t("featureFlags.searchPlaceholder")}
              />
            </div>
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
          </div>
          {visibleKeys.length === 0 ? (
            <EmptyState title={t("featureFlags.noMatches")} />
          ) : (
            <div className="[&_button]:scroll-mt-40">
              <FeatureFlagsTable
                flagKeys={visibleKeys}
                form={form}
                rolloutChangedAt={rolloutChangedAt}
                now={now}
                canEdit={isAdmin}
              />
            </div>
          )}
        </>
      )}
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
