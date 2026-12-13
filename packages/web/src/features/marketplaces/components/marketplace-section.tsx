import { SettingsSection } from "@/components/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MarketplaceActivityText } from "@/features/marketplaces/components/marketplace-activity-text";
import { MarketplaceStockChanges } from "@/features/marketplaces/components/marketplace-stock-changes";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import type { MarketplaceSectionProps } from "@/lib/interfaces/marketplaces";
import { MARKETPLACE_ACTIVITY_KINDS, marketplaceByKey } from "@magic-vault/shared";
import { useId } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function MarketplaceSection({ status, control, canManage, disabled }: MarketplaceSectionProps) {
  const { t } = useTranslation("settings");
  const switchId = useId();
  const descriptionId = useId();
  const marketplace = marketplaceByKey(status.marketplace);
  if (!marketplace) return null;
  const name = marketplace.name;
  const linkBadge =
    status.isLinked === null ? null : status.isLinked ? (
      <Badge variant="success">{t("marketplaces.linked")}</Badge>
    ) : (
      <Badge variant="warning">{t("marketplaces.notLinked")}</Badge>
    );
  return (
    <SettingsSection
      heading={name}
      description={t("marketplaces.description", { marketplace: name })}
      badge={linkBadge}
      action={
        status.isLinked === false && canManage ? (
          <Button variant="outline" nativeButton={false} render={<Link to={SETTINGS_PATHS.integrations} />}>
            {t("marketplaces.link", { marketplace: name })}
          </Button>
        ) : undefined
      }
    >
      <Table aria-label={t("marketplaces.tableLabel", { marketplace: name })}>
        <TableHeader>
          <TableRow>
            <TableHead>{t("marketplaces.columns.task")}</TableHead>
            <TableHead>{t("marketplaces.columns.how")}</TableHead>
            <TableHead>{t("marketplaces.columns.lastRun")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {MARKETPLACE_ACTIVITY_KINDS.map((kind) => (
            <TableRow key={kind}>
              <TableCell className="font-medium">{t(`marketplaces.activities.${kind}`)}</TableCell>
              <TableCell>{t(`marketplaces.methods.${marketplace.integration[kind]}`)}</TableCell>
              <TableCell>
                <MarketplaceActivityText activity={status.activities[kind]} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Controller
        control={control}
        name={`syncsStock.${marketplace.key}`}
        render={({ field }) => (
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor={switchId}>{t("marketplaces.syncStock")}</FieldLabel>
              <FieldDescription id={descriptionId}>
                {t(`marketplaces.syncStockDescriptions.${marketplace.integration.stockSync === "automatic" ? "automatic" : "checklist"}`, {
                  marketplace: name,
                })}
              </FieldDescription>
            </FieldContent>
            <Switch
              id={switchId}
              aria-describedby={descriptionId}
              checked={field.value ?? false}
              onCheckedChange={field.onChange}
              disabled={disabled}
            />
          </Field>
        )}
      />
      {status.syncsStock && <MarketplaceStockChanges status={status} canManage={canManage} />}
    </SettingsSection>
  );
}
