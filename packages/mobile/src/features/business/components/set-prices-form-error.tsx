import { useTranslation } from "react-i18next";
import { Callout } from "@/components/ui/callout";
import type { SetPricesFormErrorProps } from "@/lib/interfaces/business";

export function SetPricesFormError({ error }: SetPricesFormErrorProps) {
  const { t } = useTranslation();
  return error ? <Callout tone="destructive" title={t("business.setPrices.failed")} error={error} /> : null;
}
