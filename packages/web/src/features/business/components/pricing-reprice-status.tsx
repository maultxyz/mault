import { useBusinessAccess } from "@/features/business/api/use-business";
import type { PricingRepriceStatusProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { hasRulesChangedSinceReprice } from "@magic-vault/shared";
import { IconAlertTriangle, IconLoader2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PricingRepriceStatus({ preview, isDirty }: PricingRepriceStatusProps) {
  const { t } = useTranslation("business");
  const { settings } = useBusinessAccess();
  const needsReprice =
    !isDirty &&
    !!settings &&
    hasRulesChangedSinceReprice(
      settings.sell.rulesUpdatedAt ?? null,
      settings.sell.lastRepricedAt ?? null,
    );
  const { inventory, isDraftValid } = preview;
  const isCounting = isDirty && isDraftValid && !inventory;

  const status = () => {
    if (needsReprice) return t("pricingWorkspace.status.rulesChanged");
    if (!isDirty) return settings?.sell.lastRepricedAt === null ? t("pricingWorkspace.status.neverRepriced") : null;
    if (!isDraftValid) return t("pricingWorkspace.status.invalid");
    if (!inventory) return t("pricingWorkspace.status.counting");
    if (inventory.currency !== inventory.currentCurrency) {
      return t("pricingWorkspace.status.currencyChange", {
        total: inventory.cardCount,
        from: inventory.currentCurrency,
        to: inventory.currency,
      });
    }
    return inventory.changedCount === 0
      ? t("pricingWorkspace.status.noChanges")
      : t("pricingWorkspace.status.changes", {
          changed: inventory.changedCount,
          total: inventory.cardCount,
        });
  };
  const text = status();

  return (
    <p
      role="status"
      className={cn(
        "flex shrink-0 items-start gap-1.5 text-xs text-pretty",
        text && "border-t px-2 pt-2",
        needsReprice ? "text-warning-foreground" : "text-foreground/70",
      )}
    >
      {needsReprice && <IconAlertTriangle aria-hidden="true" className="size-4 shrink-0" />}
      {isCounting && (
        <IconLoader2
          aria-hidden="true"
          className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
        />
      )}
      {text && <span>{text}</span>}
    </p>
  );
}
