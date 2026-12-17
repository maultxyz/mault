import { EmptyState } from "@/components/empty-state";
import { SettingsSection } from "@/components/settings-section";
import { daysSinceRolloutChange } from "@/features/admin/lib/feature-flag-age";
import { FEATURE_FLAG_REMOVAL_READY_DAYS } from "@/lib/constants/admin";
import type { FeatureFlagRemovalReportProps } from "@/lib/interfaces/admin";
import { FEATURE_FLAG_KEYS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function FeatureFlagRemovalReport({
  savedRolloutOf,
  rolloutChangedAt,
  now,
}: FeatureFlagRemovalReportProps) {
  const { t } = useTranslation("admin");
  const onForEveryone = FEATURE_FLAG_KEYS.filter((key) => savedRolloutOf(key) === "everyone");
  const ready = onForEveryone
    .map((key) => ({ key, days: daysSinceRolloutChange(rolloutChangedAt, key, now) }))
    .filter(
      (flag): flag is { key: (typeof FEATURE_FLAG_KEYS)[number]; days: number } =>
        flag.days !== null && flag.days >= FEATURE_FLAG_REMOVAL_READY_DAYS,
    )
    .sort((first, second) => second.days - first.days);
  const untrackedCount = onForEveryone.filter((key) => !rolloutChangedAt[key]).length;

  return (
    <SettingsSection
      heading={t("featureFlags.removalReport.heading")}
      description={t("featureFlags.removalReport.description", {
        count: FEATURE_FLAG_REMOVAL_READY_DAYS,
      })}
    >
      {ready.length === 0 ? (
        <EmptyState size="compact" title={t("featureFlags.removalReport.empty")} />
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {ready.map(({ key, days }) => (
            <li key={key} className="flex items-baseline justify-between gap-3 py-1.5">
              <span className="min-w-0 truncate text-sm font-medium">
                {t(`featureFlags.flags.${key}.name`)}
                <span className="ml-2 font-mono text-xs font-normal text-foreground/70">{key}</span>
              </span>
              <span className="shrink-0 text-sm text-foreground/70 tabular-nums">
                {t("featureFlags.removalReport.days", { count: days })}
              </span>
            </li>
          ))}
        </ul>
      )}
      {untrackedCount > 0 && (
        <p className="text-xs text-foreground/70">
          {t("featureFlags.removalReport.untracked", { count: untrackedCount })}
        </p>
      )}
    </SettingsSection>
  );
}
