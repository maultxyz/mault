import { Button } from "@/components/ui/button";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { RepriceDialog } from "@/features/business/components/reprice-dialog";
import { REPRICE_ALL_INVENTORY_SCOPE } from "@/lib/constants/business";
import { formatShortDate } from "@/lib/format";
import type { PricingRepriceStatusProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { hasRulesChangedSinceReprice } from "@magic-vault/shared";
import { IconAlertTriangle, IconLoader2, IconWand } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PricingRepriceStatus({ preview, isDirty }: PricingRepriceStatusProps) {
  const { t } = useTranslation("business");
  const { settings } = useBusinessAccess();
  const [isRepriceOpen, setIsRepriceOpen] = useState(false);
  const lastRepricedAt = settings?.sell.lastRepricedAt ?? null;
  const needsReprice =
    !isDirty &&
    !!settings &&
    hasRulesChangedSinceReprice(settings.sell.rulesUpdatedAt ?? null, lastRepricedAt);
  const { inventory, isDraftValid } = preview;
  const isCounting = isDirty && isDraftValid && !inventory;

  const status = () => {
    if (needsReprice) return t("pricingWorkspace.status.rulesChanged");
    if (!isDirty) {
      return lastRepricedAt
        ? t("pricingWorkspace.status.lastRepriced", { date: formatShortDate(lastRepricedAt) })
        : t("pricingWorkspace.status.neverRepriced");
    }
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

  return (
    <div className="flex flex-col gap-2 border-t p-3">
      <p
        role="status"
        className={cn(
          "flex items-start gap-1.5 text-xs text-pretty",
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
        <span>{status()}</span>
      </p>
      <Button
        variant={needsReprice ? "default" : "outline"}
        className="w-full"
        disabled={isDirty}
        onClick={() => setIsRepriceOpen(true)}
      >
        <IconWand />
        {isDirty ? t("pricingWorkspace.saveToReprice") : t("pricingRules.reprice")}
      </Button>
      <RepriceDialog
        open={isRepriceOpen}
        onOpenChange={setIsRepriceOpen}
        scope={REPRICE_ALL_INVENTORY_SCOPE}
      />
    </div>
  );
}
