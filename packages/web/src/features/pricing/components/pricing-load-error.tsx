import { Callout } from "@/components/callout";
import { useTranslation } from "react-i18next";

export function PricingLoadError() {
  const { t } = useTranslation("landing");
  return (
    <div role="alert" className="mx-auto max-w-xl">
      <Callout variant="error">{t("pricing.loadFailed")}</Callout>
    </div>
  );
}
