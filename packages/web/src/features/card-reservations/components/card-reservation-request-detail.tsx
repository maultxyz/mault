import { GuestKindBadge } from "@/components/guest-kind-badge";
import { Badge } from "@/components/ui/badge";
import { BusinessDetailHeader } from "@/features/business/components/business-detail-header";
import { ReportFigures } from "@/features/business/components/report-figures";
import { formatDateTime } from "@/features/business/lib/format";
import { CardReservationNextStep } from "@/features/card-reservations/components/card-reservation-next-step";
import { CardReservationRequestActions } from "@/features/card-reservations/components/card-reservation-request-actions";
import { CardReservationRow } from "@/features/card-reservations/components/card-reservation-row";
import { useCanOpenShopCatalogs } from "@/features/card-reservations/lib/use-can-open-shop-catalogs";
import { GuestModerationMenu } from "@/features/guest-moderation/components/guest-moderation-menu";
import { SHOP_CATALOGS_PATH } from "@/lib/constants/business";
import { CARD_RESERVATION_STAGE_BADGE_VARIANTS } from "@/lib/constants/card-reservations";
import type { CardReservationRequestDetailProps } from "@/lib/interfaces/card-reservations";
import { cardReservationGroupStage, formatPrice } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function CardReservationRequestDetail({
  group,
  canAct,
  busyKey,
  onCollect,
  onRelease,
  onCreatePick,
  onReopen,
}: CardReservationRequestDetailProps) {
  const { t } = useTranslation("business");
  const canOpenShopCatalogs = useCanOpenShopCatalogs();
  const stage = cardReservationGroupStage(group);
  const activeCount = group.heldCount + group.waitingCount;
  const priceSource = group.reservations[0]?.priceSource;
  const collectedCount = group.reservations.filter(({ status }) => status === "collected").length;
  const handlers = { canAct, busyKey, onCollect, onRelease, onCreatePick };

  return (
    <article aria-label={group.guestName} className="flex flex-col gap-3">
      <BusinessDetailHeader
        title={group.guestName}
        badges={
          <>
            <Badge variant={stage ? CARD_RESERVATION_STAGE_BADGE_VARIANTS[stage] : "secondary"}>
              {stage ? t(`reservations.stages.${stage}`) : t("reservations.groupClosed")}
            </Badge>
            <GuestKindBadge isFromAccount={group.isFromAccount} />
          </>
        }
        meta={
          <>
            {`${group.guestContact} · ${t("reservations.reservedOn")} ${formatDateTime(group.createdAt)}`}
            {group.catalogName && (
              <>
                {" · "}
                {canOpenShopCatalogs ? (
                  <Link className="underline underline-offset-2" to={SHOP_CATALOGS_PATH}>
                    {group.catalogName}
                  </Link>
                ) : (
                  group.catalogName
                )}
              </>
            )}
          </>
        }
        actions={
          canAct && (
            <>
              {group.isGuestBlocked !== undefined && (
                <GuestModerationMenu
                  target={{ source: "cardReservationRequest", guid: group.requestGuid }}
                  guestName={group.guestName}
                  isGuestBlocked={group.isGuestBlocked}
                />
              )}
              {activeCount > 0 && <CardReservationRequestActions group={group} {...handlers} />}
            </>
          )
        }
      />

      <CardReservationNextStep group={group} busyKey={busyKey} onReopen={onReopen} />

      <ReportFigures
        heading={t("reservations.figures.heading")}
        tiles={
          activeCount > 0
            ? [
                {
                  key: "ready",
                  tone: "cards",
                  label: t("reservations.stages.readyForPickup"),
                  value: group.readyForPickupCount,
                },
                {
                  key: "pull",
                  tone: group.toPullCount > 0 ? "attention" : undefined,
                  label: t(
                    group.toPullCount === 0 && group.beingPickedCount > 0
                      ? "reservations.stages.beingPicked"
                      : "reservations.stages.toPull",
                  ),
                  value: group.toPullCount + group.beingPickedCount,
                },
                { key: "waiting", tone: "activity", label: t("reservations.stages.waiting"), value: group.waitingCount },
                {
                  key: "total",
                  tone: "value",
                  label: t("reservations.figures.heldTotal"),
                  value:
                    group.heldCount > 0 && priceSource
                      ? formatPrice(group.heldPriceTotal, priceSource)
                      : null,
                  ...(group.hasMissingHeldPrices
                    ? { detail: t("reservations.figures.missingPrices") }
                    : {}),
                },
              ]
            : [
                { key: "cards", tone: "cards", label: t("orders.stats.quantity"), value: group.reservations.length },
                { key: "collected", tone: "cards", label: t("reservations.stages.collected"), value: collectedCount },
              ]
        }
      />

      {group.guestNote && (
        <p className="rounded-lg bg-foreground/6 px-2.5 py-2 text-control whitespace-pre-line">
          {group.guestNote}
        </p>
      )}

      <ul className="flex flex-col divide-y divide-border rounded-card border bg-card px-3">
        {group.reservations.map((reservation) => (
          <CardReservationRow
            key={reservation.guid}
            reservation={reservation}
            group={group}
            showsCardActions={activeCount > 1}
            {...handlers}
            onReopen={group.reservations.length > 1 ? onReopen : undefined}
          />
        ))}
      </ul>
    </article>
  );
}
