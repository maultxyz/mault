import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import type { PricingLoadErrorProps } from "@/lib/interfaces/plan-pricing";
import { useTranslation } from "react-i18next";

export function PricingLoadError({ isRetrying, onRetry }: PricingLoadErrorProps) {
  const { t } = useTranslation("landing");

  return (
    <Callout
      variant="error"
      className="mx-auto max-w-xl items-center text-sm"
      action={
        <Button
          variant="outline"
          aria-disabled={isRetrying}
          onClick={isRetrying ? undefined : onRetry}
          className="aria-disabled:opacity-50"
        >
          {t(isRetrying ? "pricing.retrying" : "pricing.retry")}
        </Button>
      }
    >
      {t("pricing.loadFailed")}
    </Callout>
  );
}
