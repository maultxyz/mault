import { Button } from "@/components/ui/button";
import { useMarkTradeOfferDeclinesSeen } from "@/features/trade-offers/api/use-outgoing-trade-offers";
import { ALERT_SEVERITY_ICON_CLASS } from "@/lib/constants/colors";
import { sentTradeOfferPath } from "@/lib/constants/trade-offers";
import type { DeclinedTradeOfferTraySectionProps } from "@/lib/interfaces/trade-offers";
import { cn } from "@/lib/utils";
import { IconArrowsExchange } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function DeclinedTradeOfferTraySection({ offers, onNavigate }: DeclinedTradeOfferTraySectionProps) {
  const { t } = useTranslation("common");
  const headingId = useId();
  const markSeen = useMarkTradeOfferDeclinesSeen();
  if (offers.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-0.5">
      <h3
        id={headingId}
        className="px-1 pt-1 text-xs font-medium tracking-wide text-foreground/70 uppercase"
      >
        {t("tradeOffers.sent.declineAlerts.trayHeading")}
      </h3>
      {offers.map((offer) => {
        const name = offer.sentToName ?? t("tradeOffers.sent.unknownRecipient");
        return (
          <div key={offer.guid} className="flex items-start gap-2 rounded-md p-2 hover:bg-foreground/6">
            <IconArrowsExchange
              className={cn("mt-0.5 size-3.5 shrink-0", ALERT_SEVERITY_ICON_CLASS.warning)}
              aria-hidden
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-foreground">{t("tradeOffers.sent.declineAlerts.message", { name })}</span>
              <div className="flex flex-wrap gap-1">
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link to={sentTradeOfferPath(offer.guid)} />}
                  onClick={onNavigate}
                >
                  {t("tradeOffers.sent.declineAlerts.view")}
                </Button>
                <Button
                  variant="ghost"
                  disabled={markSeen.isPending}
                  aria-label={t("tradeOffers.sent.declineAlerts.dismissFor", { name })}
                  onClick={() => markSeen.mutate([offer.guid])}
                >
                  {t("tradeOffers.sent.declineAlerts.dismiss")}
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
