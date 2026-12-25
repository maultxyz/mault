import { useTranslation } from "react-i18next";
import { SwitchRow } from "@/components/ui/switch-row";
import { useShareLinkScanVisibilityEnabled } from "@/features/share-links/api/use-share-link-scan-visibility-enabled";
import { useShareLinkStatsVisibilityEnabled } from "@/features/share-links/api/use-share-link-stats-visibility-enabled";
import type { ShareLinkOptionSwitchesProps } from "@/lib/interfaces/share-links";

export function ShareLinkOptionSwitches({ kind, purpose, options, onChange }: ShareLinkOptionSwitchesProps) {
  const { t } = useTranslation();
  const canChooseScanVisibility = useShareLinkScanVisibilityEnabled();
  const canChooseStatsVisibility = useShareLinkStatsVisibilityEnabled() && kind === "collection";
  return (
    <>
      <SwitchRow
        title={t("shareLink.showPrices")}
        description={t("shareLink.showPricesDescription")}
        value={options.showsPrices}
        onValueChange={(showsPrices) => onChange({ showsPrices })}
      />
      {canChooseStatsVisibility ? (
        <SwitchRow
          title={t("shareLink.showStats")}
          description={t("shareLink.showStatsDescription")}
          value={options.showsStats}
          onValueChange={(showsStats) => onChange({ showsStats })}
        />
      ) : null}
      {canChooseScanVisibility ? (
        <SwitchRow
          title={t("shareLink.showScans")}
          description={t("shareLink.showScansDescription")}
          value={options.showsScans}
          onValueChange={(showsScans) => onChange({ showsScans })}
        />
      ) : null}
      {purpose === "trade" ? (
        <>
          <SwitchRow
            title={t("shareLink.requireGuestContact")}
            description={t("shareLink.requireGuestContactDescription")}
            value={options.requiresGuestContact}
            onValueChange={(requiresGuestContact) => onChange({ requiresGuestContact })}
          />
          <SwitchRow
            title={t("shareLink.requireGuestAccount")}
            description={t("shareLink.requireGuestAccountDescription")}
            value={options.requiresGuestAccount}
            onValueChange={(requiresGuestAccount) => onChange({ requiresGuestAccount })}
          />
        </>
      ) : null}
    </>
  );
}
