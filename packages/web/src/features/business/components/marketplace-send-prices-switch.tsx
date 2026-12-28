import { ConfirmDialog } from "@/components/confirm-dialog";
import { Switch } from "@/components/ui/switch";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { MarketplaceSendPricesSwitchProps } from "@/lib/interfaces/business";
import { useId, useState } from "react";
import { useController } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function MarketplaceSendPricesSwitch({
  control,
  marketplaceKey,
  marketplaceName,
  disabled,
}: MarketplaceSendPricesSwitchProps) {
  const { t } = useTranslation("business");
  const id = useId();
  const isMobile = useIsMobile();
  const [asksToAcceptLiability, setAsksToAcceptLiability] = useState(false);
  const { field } = useController({
    control,
    name: `sell.marketplaces.${marketplaceKey}.sendsAfterReprice`,
  });
  return (
    <div className="flex items-start gap-3">
      <Switch
        id={id}
        checked={field.value}
        disabled={disabled}
        onCheckedChange={(checked) => {
          if (checked) setAsksToAcceptLiability(true);
          else field.onChange(false);
        }}
        aria-describedby={`${id}-hint`}
      />
      <div className="flex flex-col gap-0.5">
        <label htmlFor={id} className="text-control font-medium">
          {t("pricingWorkspace.marketplaces.send")}
        </label>
        <p id={`${id}-hint`} className="text-xs text-pretty text-foreground/70">
          {t(isMobile ? "pricingWorkspace.marketplaces.phoneSendHint" : "pricingWorkspace.marketplaces.sendHint", {
            marketplace: marketplaceName,
          })}
        </p>
      </div>
      <ConfirmDialog
        open={asksToAcceptLiability}
        onOpenChange={setAsksToAcceptLiability}
        title={t("pricingWorkspace.marketplaces.liability.title", { marketplace: marketplaceName })}
        description={t("pricingWorkspace.marketplaces.liability.description", {
          marketplace: marketplaceName,
        })}
        confirmLabel={t("pricingWorkspace.marketplaces.liability.confirm")}
        cancelLabel={t("pricingWorkspace.marketplaces.liability.cancel")}
        onConfirm={() => {
          field.onChange(true);
          setAsksToAcceptLiability(false);
        }}
      />
    </div>
  );
}
