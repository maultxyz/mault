import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { usePricingRuleTest } from "@/features/business/api/use-pricing-rule-test";
import { PricingCardTester } from "@/features/business/components/pricing-card-tester";
import type { PricingRuleTestOptions } from "@/lib/interfaces/business";
import { IconFlask } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PricingRuleTestDrawer(options: PricingRuleTestOptions) {
  const { t } = useTranslation("business");
  const [isOpen, setIsOpen] = useState(false);
  const test = usePricingRuleTest(options);
  return (
    <>
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        <IconFlask />
        {t("pricingWorkspace.tester.heading")}
      </Button>
      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[85dvh]">
          <DrawerTitle className="sr-only">{t("pricingWorkspace.tester.heading")}</DrawerTitle>
          <div className="flex min-h-0 flex-col gap-2 overflow-y-auto px-1 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {!test.preview.isDraftValid && (
              <Callout variant="warning">{t("pricingWorkspace.status.invalid")}</Callout>
            )}
            {test.fallbackRule && (
              <PricingCardTester
                preview={test.preview}
                rules={test.rules}
                fallbackRule={test.fallbackRule}
                viewedRuleId={options.ruleId}
                marketplacePricing={test.marketplacePricing}
                cardCount={null}
                selectedScanId={test.scanId}
                isLoadingCards={test.isLoadingCards}
                onSelectCard={test.selectCard}
              />
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
