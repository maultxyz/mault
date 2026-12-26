import { formatPriceInCurrency, MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { usePricingRuleTest } from "@/features/business/api/use-pricing-rule-test";
import { PricingTestSheet } from "@/features/business/components/pricing-test-sheet";
import type { PricingRuleTesterProps } from "@/lib/interfaces/business";

export function PricingRuleTester(props: PricingRuleTesterProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const test = usePricingRuleTest(props);
  const example = test.pipeline?.example;
  const sellPrice = example?.sellPrice;
  return (
    <>
      <ListGroup>
        <ListRow
          icon="search"
          title={t("business.pricingWorkspace.tester.heading")}
          subtitle={example?.cardName}
          subtitleNumberOfLines={1}
          value={
            example && test.pipeline
              ? sellPrice == null
                ? MISSING_PRICE_TEXT
                : formatPriceInCurrency(sellPrice, test.pipeline.currency)
              : undefined
          }
          onPress={() => setIsOpen(true)}
        />
      </ListGroup>
      <PricingTestSheet
        visible={isOpen}
        isRuleFinished={props.rule !== null}
        test={test}
        viewedRuleId={props.ruleId}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
