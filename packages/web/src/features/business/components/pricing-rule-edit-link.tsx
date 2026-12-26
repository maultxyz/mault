import { Button } from "@/components/ui/button";
import { pricingRulePath } from "@/lib/constants/business";
import type { PricingRuleEditLinkProps } from "@/lib/interfaces/business";
import { IconPencil } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function PricingRuleEditLink({ ruleId, name, disabled }: PricingRuleEditLinkProps) {
  const { t } = useTranslation("business");
  const label = t("pricingRules.edit", { name });
  if (disabled) {
    return (
      <Button variant="ghost" size="icon" aria-label={label} disabled>
        <IconPencil />
      </Button>
    );
  }
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      nativeButton={false}
      render={<Link to={pricingRulePath(ruleId)} />}
    >
      <IconPencil />
    </Button>
  );
}
