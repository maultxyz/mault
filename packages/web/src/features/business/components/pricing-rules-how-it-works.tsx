import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { PRICING_RULES_HOW_IT_WORKS_STEPS } from "@/lib/constants/business";
import { useTranslation } from "react-i18next";

export function PricingRulesHowItWorks() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const title = t("pricingRules.howItWorks.title");
  const steps = (
    <ol
      aria-label={title}
      className="grid list-inside list-decimal gap-x-6 gap-y-1 text-xs text-foreground/70 tabular-nums md:grid-cols-3"
    >
      {PRICING_RULES_HOW_IT_WORKS_STEPS.map((step) => (
        <li key={step}>{t(`pricingRules.howItWorks.${step}`)}</li>
      ))}
    </ol>
  );
  if (!isMobile) return steps;
  return (
    <Accordion className="border-t">
      <AccordionItem value="how-it-works">
        <AccordionTrigger className="font-medium">{title}</AccordionTrigger>
        <AccordionContent className="pb-1">{steps}</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
