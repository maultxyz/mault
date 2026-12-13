import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { MARKETPLACE_ACTIVITY_KINDS, marketplaceByKey, type MarketplaceActivity } from "@magic-vault/shared";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SwitchRow } from "@/components/ui/switch-row";
import { MarketplaceStockChanges } from "@/features/marketplaces/components/marketplace-stock-changes";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { formatDateTime } from "@/lib/dates";
import type { MarketplaceSettingsSectionProps } from "@/lib/interfaces/marketplaces";

export function MarketplaceSettingsSection({ status, control, canManage, disabled }: MarketplaceSettingsSectionProps) {
  const { t, i18n } = useTranslation();
  const marketplace = marketplaceByKey(status.marketplace);
  if (!marketplace) return null;
  const name = marketplace.name;
  const activityText = (activity: MarketplaceActivity | undefined) => {
    const failedLast =
      !!activity?.lastFailedAt && (!activity.lastSucceededAt || activity.lastFailedAt > activity.lastSucceededAt);
    if (failedLast && activity?.lastFailedAt) {
      return t("settings.marketplaces.lastFailed", { date: formatDateTime(activity.lastFailedAt, i18n.language) });
    }
    if (activity?.lastSucceededAt) {
      return t("settings.marketplaces.lastSucceeded", { date: formatDateTime(activity.lastSucceededAt, i18n.language) });
    }
    return t("settings.marketplaces.neverRan");
  };
  return (
    <SettingsSection
      title={name}
      description={t("settings.marketplaces.description", { marketplace: name })}
      badge={
        status.isLinked === null
          ? undefined
          : status.isLinked
            ? t("settings.marketplaces.linked")
            : t("settings.marketplaces.notLinked")
      }
    >
      <ListGroup>
        {MARKETPLACE_ACTIVITY_KINDS.map((kind) => (
          <ListRow
            key={kind}
            title={t(`settings.marketplaces.activities.${kind}`)}
            subtitle={[
              t(`settings.marketplaces.methods.${marketplace.integration[kind]}`),
              activityText(status.activities[kind]),
            ].join("\n")}
            subtitleNumberOfLines={2}
          />
        ))}
      </ListGroup>
      <Controller
        control={control}
        name={`syncsStock.${marketplace.key}`}
        render={({ field }) => (
          <SwitchRow
            title={t("settings.marketplaces.syncStock")}
            description={t(
              `settings.marketplaces.syncStockDescriptions.${marketplace.integration.stockSync === "automatic" ? "automatic" : "checklist"}`,
              { marketplace: name },
            )}
            value={field.value ?? false}
            onValueChange={field.onChange}
            disabled={disabled}
          />
        )}
      />
      {status.syncsStock ? <MarketplaceStockChanges status={status} canManage={canManage} /> : null}
    </SettingsSection>
  );
}
