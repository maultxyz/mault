import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDeclineUnavailableTradeOffers, useTradeOffers } from "@/features/trade-offers/api/trade-offers";
import { tradeOfferPath } from "@/lib/constants/trade-offers";
import type { UnavailableTradeOffersDialogProps } from "@/lib/interfaces/trade-offers";
import {
  closeUnavailableTradeOffers,
  useReviewedUnavailableOfferGuids,
} from "@/lib/unavailable-trade-offers-store";
import { currentlyWantedScanIds, unavailableTradeOffers } from "@magic-vault/shared";
import { IconChevronRight, IconLoader2, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

function UnavailableTradeOffersDialog({ guids }: UnavailableTradeOffersDialogProps) {
  const { t } = useTranslation("common");
  const { data } = useTradeOffers();
  const decline = useDeclineUnavailableTradeOffers();
  const offers = unavailableTradeOffers(data ?? []).filter((offer) => guids.includes(offer.guid));
  if (offers.length === 0) return null;

  return (
    <Dialog open onOpenChange={(open) => !open && !decline.isPending && closeUnavailableTradeOffers()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("tradeOffers.conflicts.blockedTitle", { count: offers.length })}</DialogTitle>
          <DialogDescription>{t("tradeOffers.conflicts.blockedDescription")}</DialogDescription>
        </DialogHeader>
        <ul className="flex max-h-72 flex-col divide-y divide-border overflow-y-auto rounded-lg border">
          {offers.map((offer) => (
            <li key={offer.guid}>
              <Link
                to={tradeOfferPath(offer.guid)}
                onClick={closeUnavailableTradeOffers}
                className="flex items-center gap-2 px-3 py-2 outline-none hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-control font-medium">
                    {offer.guestName || t("tradeOffers.library.unnamedGuest")}
                  </span>
                  <span className="block text-xs text-foreground/70">
                    {t("tradeOffers.conflicts.unavailableOfTotal", {
                      count: offer.unavailableWantedScanIds?.length ?? 0,
                      total: currentlyWantedScanIds(offer).length,
                    })}
                  </span>
                </span>
                <IconChevronRight aria-hidden className="size-4 shrink-0 text-foreground/70" />
              </Link>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="outline" disabled={decline.isPending} onClick={closeUnavailableTradeOffers}>
            {t("tradeOffers.conflicts.keep")}
          </Button>
          <Button
            variant="destructive"
            disabled={decline.isPending}
            onClick={() =>
              decline.mutate(
                offers.map((offer) => offer.guid),
                { onSuccess: closeUnavailableTradeOffers },
              )
            }
          >
            {decline.isPending ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconX />}
            {t("tradeOffers.conflicts.decline", { count: offers.length })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UnavailableTradeOffersHost() {
  const guids = useReviewedUnavailableOfferGuids();
  return guids.length > 0 ? <UnavailableTradeOffersDialog guids={guids} /> : null;
}
