import { CardImage } from "@/components/card-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMyCardReservationActions } from "@/features/card-reservations/api/use-my-card-reservations";
import { useCardReservationStatusText } from "@/features/card-reservations/lib/use-card-reservation-status-text";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import {
  CARD_RESERVATION_STATUS_BADGE_VARIANTS,
  MY_CARD_RESERVATION_STAGE_ICONS,
} from "@/lib/constants/card-reservations";
import type {
  MyCardReservationRequestProps,
  MyCardReservationTileProps,
  MyCardReservationTilesProps,
} from "@/lib/interfaces/card-reservations";
import { cn } from "@/lib/utils";
import { guestCardReservationCounts, isActiveCardReservationStatus } from "@magic-vault/shared";
import { IconExternalLink, IconLoader2, IconX } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

function MyCardReservationTile({ reservation, isNew, isCancelling, onCancel }: MyCardReservationTileProps) {
  const { t } = useTranslation("common");
  const { t: tCards } = useTranslation("cards");
  const statusText = useCardReservationStatusText();
  const isActive = isActiveCardReservationStatus(reservation.status);
  const { card } = reservation;
  return (
    <li className="flex flex-col gap-2 rounded-card border bg-card p-2">
      <CardImage
        src={card.imageUrl ?? undefined}
        alt={card.name}
        loading="lazy"
        className="aspect-[2.5/3.5] w-full rounded-md"
      />
      <div className="flex min-w-0 flex-col gap-0.5 px-0.5">
        <span className="mb-1 flex flex-wrap gap-1">
          <Badge
            variant={
              reservation.isReadyForPickup ? "success" : CARD_RESERVATION_STATUS_BADGE_VARIANTS[reservation.status]
            }
          >
            {reservation.isReadyForPickup
              ? tCards("reservations.status.readyForPickup")
              : tCards(`reservations.status.${reservation.status}`)}
          </Badge>
          {isNew && <Badge variant="default">{t("myReservations.new")}</Badge>}
        </span>
        <span className="line-clamp-2 text-sm font-medium">{card.name}</span>
        <span className="truncate text-xs text-foreground/70">
          {[card.setName || card.setCode.toUpperCase(), card.collectorNumber ? `#${card.collectorNumber}` : null]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <span className="mt-1 flex flex-wrap gap-1">
          <Badge variant="secondary">{card.condition}</Badge>
          {card.isFoil && <FoilFinishBadge foilType={card.foilType} />}
        </span>
      </div>
      {isActive && <p className="px-0.5 text-xs text-foreground/70">{statusText(reservation)}</p>}
      {isActive && (
        <Button
          variant="outline"
          className="mt-auto w-full"
          disabled={isCancelling}
          aria-label={tCards("reservations.cancelFor", { name: card.name })}
          onClick={() => onCancel({ kind: "reservation", reservationGuid: reservation.guid })}
        >
          {isCancelling ? <IconLoader2 className="animate-spin" /> : <IconX />}
          {tCards("reservations.cancel")}
        </Button>
      )}
    </li>
  );
}

function MyCardReservationTiles({ title, reservations, newGuids }: MyCardReservationTilesProps) {
  const headingId = useId();
  const { cancel, isCancelling } = useMyCardReservationActions();
  if (reservations.length === 0) return null;
  return (
    <section aria-labelledby={title ? headingId : undefined} className="flex flex-col gap-2">
      {title && (
        <h3 id={headingId} className="font-heading text-sm font-semibold">
          {title}
        </h3>
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2 md:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
        {reservations.map((reservation) => (
          <MyCardReservationTile
            key={reservation.guid}
            reservation={reservation}
            isNew={newGuids.has(reservation.guid)}
            isCancelling={isCancelling({ kind: "reservation", reservationGuid: reservation.guid })}
            onCancel={cancel.mutate}
          />
        ))}
      </ul>
    </section>
  );
}

export function MyCardReservationRequest({
  requestGuid,
  reservations,
  newGuids,
  headingLevel: Heading = "h3",
  hasStickyHeader = false,
}: MyCardReservationRequestProps) {
  const { t, i18n } = useTranslation("common");
  const { t: tCards } = useTranslation("cards");
  const { cancel, isCancelling } = useMyCardReservationActions();
  const first = reservations[0];
  const title = first?.catalogName ?? t("myReservations.unknownCatalog");
  const requestTarget = { kind: "request" as const, requestGuid };
  const activeReservations = reservations.filter((reservation) => isActiveCardReservationStatus(reservation.status));
  const pastReservations = reservations.filter((reservation) => !isActiveCardReservationStatus(reservation.status));
  const counts = guestCardReservationCounts(reservations);
  const stages = (["readyForPickup", "held", "waiting"] as const).filter((stage) => counts[stage] > 0);
  const reservedOn = new Date(first?.createdAt ?? Date.now()).toLocaleDateString(i18n.language, {
    dateStyle: "medium",
  });

  return (
    <div className="flex flex-col gap-3">
      <div
        className={cn(
          "flex flex-wrap items-center gap-2",
          hasStickyHeader &&
            "sticky -top-2 z-10 -mx-3 -mt-2 border-b bg-background/80 p-2 pl-3 backdrop-blur-2xl",
        )}
      >
        <div className="mr-auto flex min-w-0 flex-col">
          <Heading className="truncate font-heading text-lg font-semibold">{title}</Heading>
          <p className="text-xs text-foreground/70">
            {[
              tCards("reservations.requestReservedOn", { date: reservedOn }),
              tCards("reservations.requestCardCount", { count: reservations.length }),
            ].join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {first?.catalogUrl && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={first.catalogUrl} target="_blank" rel="noopener noreferrer" />}
            >
              <IconExternalLink />
              {t("myReservations.openCatalog")}
              <span className="sr-only">{t("publicNav.opensInNewTab")}</span>
            </Button>
          )}
          {activeReservations.length > 1 && (
            <Button
              variant="outline"
              disabled={isCancelling(requestTarget)}
              aria-label={tCards("reservations.cancelAllFor", { count: activeReservations.length, name: title })}
              onClick={() => cancel.mutate(requestTarget)}
            >
              {isCancelling(requestTarget) && <IconLoader2 className="animate-spin" />}
              {tCards("reservations.cancelAll", { count: activeReservations.length })}
            </Button>
          )}
        </div>
      </div>
      {stages.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={t("myReservations.stagesLabel")}>
          {stages.map((stage) => {
            const StageIcon = MY_CARD_RESERVATION_STAGE_ICONS[stage];
            return (
              <li
                key={stage}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg bg-foreground/6 px-2.5 py-1.5 text-control tabular-nums",
                  stage === "readyForPickup" && "font-medium text-success-foreground",
                )}
              >
                <StageIcon aria-hidden className="size-4" />
                {tCards(`reservations.requestCounts.${stage}`, { count: counts[stage] })}
              </li>
            );
          })}
        </ul>
      )}
      <MyCardReservationTiles reservations={activeReservations} newGuids={newGuids} />
      <MyCardReservationTiles
        title={activeReservations.length > 0 ? t("myReservations.past") : undefined}
        reservations={pastReservations}
        newGuids={newGuids}
      />
    </div>
  );
}
