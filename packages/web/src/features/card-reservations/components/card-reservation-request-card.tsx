import { GuestKindBadge } from "@/components/guest-kind-badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/features/business/lib/format";
import { GuestModerationMenu } from "@/features/guest-moderation/components/guest-moderation-menu";
import { CardReservationCheckbox } from "@/features/card-reservations/components/card-reservation-checkbox";
import { CardReservationRow } from "@/features/card-reservations/components/card-reservation-row";
import { CardReservationRequestActions } from "@/features/card-reservations/components/card-reservation-request-actions";
import { CardReservationReopenButton } from "@/features/card-reservations/components/card-reservation-reopen-button";
import { useCardReservationGroupSummary } from "@/features/card-reservations/lib/use-card-reservation-group-summary";
import { picksPath, salesPath } from "@/lib/constants/business";
import type { CardReservationRequestCardProps } from "@/lib/interfaces/card-reservations";
import { formatPrice } from "@magic-vault/shared";
import { IconTruckDelivery } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function CardReservationRequestCard({
  group,
  canAct,
  busyKey,
  onCollect,
  onRelease,
  onCreatePick,
  onReopen,
  checkedGuids,
  onToggleChecked,
}: CardReservationRequestCardProps) {
  const { t } = useTranslation("business");
  const headingId = useId();
  const summary = useCardReservationGroupSummary();
  const activeCount = group.heldCount + group.waitingCount;
  const priceSource = group.reservations[0]?.priceSource;

  return (
    <article
      aria-labelledby={headingId}
      className="flex flex-col gap-2 rounded-card border bg-card p-3 md:p-2.5"
    >
      <header className="flex items-start justify-between gap-2">
        {onToggleChecked && checkedGuids && (
          <span className="mt-0.5 flex">
            <CardReservationCheckbox
              group={group}
              checkedGuids={checkedGuids}
              onToggle={onToggleChecked}
            />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 id={headingId} className="text-sm font-semibold break-words">
              {group.guestName}
            </h3>
            <GuestKindBadge isFromAccount={group.isFromAccount} />
          </div>
          <p className="text-xs break-words text-foreground/70">
            {[
              group.guestContact,
              `${t("reservations.reservedOn")} ${formatDateTime(group.createdAt)}`,
              group.catalogName,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {canAct && group.isGuestBlocked !== undefined && (
          <GuestModerationMenu
            target={{ source: "cardReservationRequest", guid: group.requestGuid }}
            guestName={group.guestName}
            isGuestBlocked={group.isGuestBlocked}
          />
        )}
      </header>
      {group.guestNote && (
        <p className="rounded-lg bg-foreground/6 p-2 text-xs whitespace-pre-line">
          {group.guestNote}
        </p>
      )}
      {group.pickOrders.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {group.pickOrders.map((order) => (
            <Button
              key={order.guid}
              variant="outline"
              nativeButton={false}
              render={<Link to={picksPath(order.guid)} />}
            >
              <IconTruckDelivery />
              {t("reservations.openPick", { name: order.name })}
            </Button>
          ))}
        </div>
      )}
      <ul className="flex flex-col divide-y divide-border">
        {group.reservations.map((reservation) => (
          <CardReservationRow
            key={reservation.guid}
            reservation={reservation}
            group={group}
            showsCardActions={activeCount > 1}
            canAct={canAct}
            busyKey={busyKey}
            onCollect={onCollect}
            onRelease={onRelease}
            onCreatePick={onCreatePick}
            onReopen={group.reservations.length > 1 ? onReopen : undefined}
          />
        ))}
      </ul>
      {activeCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
          <div className="flex flex-col text-xs">
            <span>{summary(group)}</span>
            {group.heldCount > 0 && priceSource && (
              <span className="text-foreground/70">
                {t(
                  group.hasMissingHeldPrices
                    ? "reservations.heldTotalMissingPrices"
                    : "reservations.heldTotal",
                  { total: formatPrice(group.heldPriceTotal, priceSource) },
                )}
              </span>
            )}
          </div>
          {canAct && (
            <CardReservationRequestActions
              group={group}
              busyKey={busyKey}
              onCollect={onCollect}
              onRelease={onRelease}
              onCreatePick={onCreatePick}
            />
          )}
        </div>
      )}
      {activeCount === 0 && (
        <div className="flex flex-wrap gap-1.5 empty:hidden">
          {group.reservations.some(({ status }) => status === "collected") && (
            <Button variant="outline" nativeButton={false} render={<Link to={salesPath()} />}>
              {t("orders.nextStep.seeSales")}
            </Button>
          )}
          <CardReservationReopenButton group={group} busyKey={busyKey} onReopen={onReopen} />
        </div>
      )}
    </article>
  );
}
