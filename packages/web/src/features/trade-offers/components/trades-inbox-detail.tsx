import { MyCardReservationRequest } from "@/features/card-reservations/components/my-card-reservation-request";
import { StatusMessagesSwitch } from "@/features/status-messages/components/status-messages-switch";
import { OutgoingTradeOfferDetail } from "@/features/trade-offers/components/outgoing-trade-offer-detail";
import { TradeOfferDetail } from "@/features/trade-offers/components/trade-offer-detail";
import type { TradesInboxDetailProps } from "@/lib/interfaces/trade-offers";

export function TradesInboxDetail({ item, newReservationGuids }: TradesInboxDetailProps) {
  if (item.kind === "received") return <TradeOfferDetail key={item.key} offer={item.offer} />;
  if (item.kind === "sent") return <OutgoingTradeOfferDetail key={item.key} offer={item.offer} />;
  return (
    <div className="flex flex-col gap-2">
      <MyCardReservationRequest
        key={item.key}
        requestGuid={item.requestGuid}
        reservations={item.reservations}
        newGuids={newReservationGuids}
        headingLevel="h2"
        hasStickyHeader
      />
      <StatusMessagesSwitch kind="cardReservations" />
    </div>
  );
}
