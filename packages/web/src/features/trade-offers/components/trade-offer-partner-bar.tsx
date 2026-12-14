import { GuestKindBadge } from "@/components/guest-kind-badge";
import { Badge } from "@/components/ui/badge";
import { GuestModerationMenu } from "@/features/guest-moderation/components/guest-moderation-menu";
import { tradeOfferGuestLabel } from "@/features/trade-offers/lib/trade-offer-row-text";
import type { TradeOfferPartnerBarProps } from "@/lib/interfaces/trade-offers";
import { IconAddressBook, IconMessage } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function TradeOfferPartnerBar({ offer }: TradeOfferPartnerBarProps) {
  const { t } = useTranslation("common");
  const isInPerson = offer.linkKind === "inPerson";
  const name = tradeOfferGuestLabel(offer, t);

  return (
    <section aria-label={t("tradeOffers.inPerson.detailsTitle")} className="flex items-start gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold">{name}</span>
          {!isInPerson && <GuestKindBadge isFromAccount={offer.isFromAccount} />}
          {offer.isGuestBlocked && <Badge variant="destructive">{t("guestModeration.blockedBadge")}</Badge>}
        </div>
        <p className="flex items-center gap-1.5 text-control">
          <IconAddressBook aria-hidden className="size-4 shrink-0 text-foreground/70" />
          <span className="sr-only">{t("tradeOffers.contact")}: </span>
          {offer.guestContact ? (
            <span className="min-w-0 break-words select-all">{offer.guestContact}</span>
          ) : (
            <span className="text-foreground/70">{t("tradeOffers.noContact")}</span>
          )}
        </p>
        {offer.guestNote && (
          <p className="flex items-start gap-1.5 text-control">
            <IconMessage aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/70" />
            <span className="sr-only">{t("tradeOffers.note")}: </span>
            <span className="min-w-0 break-words whitespace-pre-line">{offer.guestNote}</span>
          </p>
        )}
      </div>
      {!isInPerson && offer.isGuestBlocked !== undefined && (
        <GuestModerationMenu
          target={{ source: "tradeOffer", guid: offer.guid }}
          guestName={name}
          isGuestBlocked={offer.isGuestBlocked}
        />
      )}
    </section>
  );
}
