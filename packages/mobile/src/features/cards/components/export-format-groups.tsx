import { useQuery } from "@tanstack/react-query";
import { exportMarketplaceChoices, splitExportAdapters, type ExportAdapter } from "@magic-vault/shared";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import type { ExportFormatGroupsProps } from "@/lib/interfaces/cards";

export function ExportFormatGroups({
  adapters,
  disabled,
  cardCount,
  asksForMarketplace = true,
  onExport,
}: ExportFormatGroupsProps) {
  const { t } = useTranslation();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const [chosenAdapter, setChosenAdapter] = useState<ExportAdapter | null>(null);
  const choicesFor = (adapter: ExportAdapter) =>
    exportMarketplaceChoices(adapter, asksForMarketplace && canListOnMarketplaces, billing.data?.featureFlags);

  useEffect(() => {
    if (chosenAdapter) AccessibilityInfo.announceForAccessibility(t("export.listing.title"));
  }, [chosenAdapter, t]);

  const chooseFormat = (adapter: ExportAdapter) => {
    if (choicesFor(adapter).length > 0) setChosenAdapter(adapter);
    else onExport({ adapter });
  };
  const { builtIn, custom } = splitExportAdapters(adapters);
  const rows = (group: ExportAdapter[]) => (
    <ListGroup>
      {group.map((adapter) => (
        <ListRow key={adapter.key} icon="upload" title={adapter.label} disabled={disabled} onPress={() => chooseFormat(adapter)} />
      ))}
    </ListGroup>
  );

  if (chosenAdapter) {
    return (
      <View style={{ gap: SPACING.md }}>
        <View style={{ gap: SPACING.xs }}>
          <AppText weight="semibold" accessibilityRole="header">
            {t("export.listing.title")}
          </AppText>
          <AppText size="sm" tone="secondary">
            {t("export.listing.description", { count: cardCount })}
          </AppText>
        </View>
        <ListGroup>
          {choicesFor(chosenAdapter).map((marketplace) => (
            <ListRow
              key={marketplace.key}
              title={t("export.listing.yes", { marketplace: marketplace.name })}
              selected={marketplace.key === chosenAdapter.marketplace || undefined}
              disabled={disabled}
              onPress={() => onExport({ adapter: chosenAdapter, listedOn: marketplace.key })}
            />
          ))}
          <ListRow
            title={t("export.listing.no")}
            disabled={disabled}
            onPress={() => onExport({ adapter: chosenAdapter, listedOn: null })}
          />
        </ListGroup>
        <ListGroup>
          <ListRow title={t("export.listing.back")} disabled={disabled} onPress={() => setChosenAdapter(null)} />
        </ListGroup>
      </View>
    );
  }

  if (custom.length === 0) return rows(builtIn);

  return (
    <View style={{ gap: SPACING.md }}>
      {[
        { key: "builtIn", title: t("export.builtInFormats"), group: builtIn },
        { key: "custom", title: t("export.customFormats"), group: custom },
      ].map((section) => (
        <View key={section.key} style={{ gap: SPACING.xs }}>
          <AppText size="sm" tone="secondary" weight="semibold" accessibilityRole="header">
            {section.title}
          </AppText>
          {rows(section.group)}
        </View>
      ))}
    </View>
  );
}
