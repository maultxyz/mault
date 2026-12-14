import { Button } from "@/components/ui/button";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { TradeLinksDialog } from "@/features/trade-offers/components/trade-links-dialog";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { IconLink } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function TradeLinksButton() {
  const { t } = useTranslation("common");
  const isMobile = useIsMobile();
  const isEnabled = useFeatureFlag("tradeLinksList");
  const [isOpen, setIsOpen] = useState(false);
  if (!isEnabled) return null;

  return (
    <>
      {isMobile ? (
        <Button
          variant="outline"
          size="icon"
          aria-label={t("tradeOffers.tradeLinks.button")}
          onClick={() => setIsOpen(true)}
        >
          <IconLink />
        </Button>
      ) : (
        <Button variant="outline" onClick={() => setIsOpen(true)}>
          <IconLink />
          {t("tradeOffers.tradeLinks.button")}
        </Button>
      )}
      <TradeLinksDialog open={isOpen} onOpenChange={setIsOpen} />
    </>
  );
}
