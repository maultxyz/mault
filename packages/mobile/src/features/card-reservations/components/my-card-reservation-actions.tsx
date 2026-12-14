import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Linking } from "react-native";
import {
  CARD_RESERVATION_HOLDER_QUEUE_POSITION,
  guestCardReservationCounts,
  isActiveCardReservationStatus,
  type MyCardReservation,
} from "@magic-vault/shared";
import { OptionSheet } from "@/components/ui/option-sheet";
import { useToast } from "@/components/ui/toast-provider";
import {
  cancelMyCardReservations,
  markMyCardReservationAlertsSeen,
  myCardReservationsQueryKey,
  myCardReservationsQueryOptions,
} from "@/features/card-reservations/api/my-card-reservations";
import { useSession } from "@/lib/auth/session";
import {
  MY_CARD_RESERVATION_ACTION_CANCEL,
  MY_CARD_RESERVATION_ACTION_CANCEL_ALL,
  MY_CARD_RESERVATION_ACTION_OPEN_CATALOG,
  MY_CARD_RESERVATION_OPTION_SEPARATOR,
} from "@/lib/constants/card-reservations";
import type {
  MyCardReservationCancelTarget,
  MyCardReservationGroup,
  MyCardReservationActionsSheetProps,
} from "@/lib/interfaces/card-reservations";

function useStatusText() {
  const { t, i18n } = useTranslation();
  return (reservation: MyCardReservation) => {
    if (reservation.status === "ready") {
      const date = reservation.holdExpiresAt
        ? new Date(reservation.holdExpiresAt).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" })
        : null;
      if (!date) return t("myReservations.held");
      return reservation.isReadyForPickup
        ? t("myReservations.readyForPickupUntil", { date })
        : t("myReservations.heldUntil", { date });
    }
    if (reservation.status === "waiting") {
      return t("myReservations.aheadOfYou", {
        count: (reservation.queuePosition ?? 0) - CARD_RESERVATION_HOLDER_QUEUE_POSITION,
      });
    }
    return null;
  };
}

export function useMyCardReservationGroupSummary() {
  const { t } = useTranslation();
  return (group: MyCardReservationGroup) => {
    const counts = guestCardReservationCounts(group.reservations);
    const stages = (
      [
        ["readyForPickup", counts.readyForPickup],
        ["held", counts.held],
        ["waiting", counts.waiting],
      ] as const
    )
      .filter(([, count]) => count > 0)
      .map(([stage, count]) => t(`myReservations.requestCounts.${stage}`, { count }))
      .join(", ");
    const cards = t("myReservations.requestCardCount", { count: group.reservations.length });
    return stages ? t("myReservations.requestSummary", { cards, stages }) : cards;
  };
}

export function useMyCardReservationNewGuids(): ReadonlySet<string> {
  const queryClient = useQueryClient();
  const userId = useSession().user?.id ?? null;
  const reservations = useQuery(myCardReservationsQueryOptions(userId));
  const newGuidsRef = useRef(new Set<string>());
  const markSeen = useMutation({
    mutationFn: markMyCardReservationAlertsSeen,
    onSettled: () => queryClient.invalidateQueries({ queryKey: myCardReservationsQueryKey(userId) }),
  });
  const alertedGuids = (reservations.data ?? [])
    .filter((reservation) => reservation.guestAlert !== null)
    .map((reservation) => reservation.guid);
  for (const guid of alertedGuids) newGuidsRef.current.add(guid);
  const alertedKey = alertedGuids.join(",");
  const markAlertsSeen = markSeen.mutate;

  useEffect(() => {
    if (alertedKey) markAlertsSeen(alertedKey.split(","));
  }, [alertedKey, markAlertsSeen]);

  return newGuidsRef.current;
}

export function MyCardReservationActionsSheet({ group, onClose }: MyCardReservationActionsSheetProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const userId = useSession().user?.id ?? null;
  const statusText = useStatusText();
  const cancel = useMutation({
    mutationFn: (target: MyCardReservationCancelTarget) => cancelMyCardReservations(target),
    onSuccess: () => showToast({ message: t("myReservations.cancelled"), tone: "success" }),
    onError: (error) => showToast({ message: error.message || t("myReservations.cancelFailed"), tone: "destructive" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: myCardReservationsQueryKey(userId) }),
  });

  const confirmCancel = (title: string, target: MyCardReservationCancelTarget) =>
    Alert.alert(title, t("myReservations.cancelConfirmDescription"), [
      { text: t("myReservations.keep"), style: "cancel" },
      { text: t("myReservations.cancel"), style: "destructive", onPress: () => cancel.mutate(target) },
    ]);

  const runAction = (option: string) => {
    onClose();
    if (!group) return;
    const [action, reservationGuid] = option.split(MY_CARD_RESERVATION_OPTION_SEPARATOR);
    const catalogUrl = group.reservations[0]?.catalogUrl;
    if (action === MY_CARD_RESERVATION_ACTION_OPEN_CATALOG && catalogUrl) void Linking.openURL(catalogUrl);
    if (action === MY_CARD_RESERVATION_ACTION_CANCEL_ALL) {
      const activeCount = group.reservations.filter((reservation) => isActiveCardReservationStatus(reservation.status)).length;
      confirmCancel(t("myReservations.cancelAllConfirmTitle", { count: activeCount }), {
        kind: "request",
        requestGuid: group.requestGuid,
      });
    }
    if (action === MY_CARD_RESERVATION_ACTION_CANCEL) {
      const reservation = group.reservations.find((candidate) => candidate.guid === reservationGuid);
      if (reservation) {
        confirmCancel(t("myReservations.cancelConfirmTitle", { name: reservation.card.name }), {
          kind: "reservation",
          reservationGuid: reservation.guid,
        });
      }
    }
  };

  const groupOptions = (current: MyCardReservationGroup) => {
    const active = current.reservations.filter((reservation) => isActiveCardReservationStatus(reservation.status));
    return [
      ...(current.reservations[0]?.catalogUrl
        ? [{ value: MY_CARD_RESERVATION_ACTION_OPEN_CATALOG, label: t("myReservations.openCatalog") }]
        : []),
      ...(active.length > 1
        ? [{ value: MY_CARD_RESERVATION_ACTION_CANCEL_ALL, label: t("myReservations.cancelAll", { count: active.length }) }]
        : []),
      ...active.map((reservation) => ({
        value: `${MY_CARD_RESERVATION_ACTION_CANCEL}${MY_CARD_RESERVATION_OPTION_SEPARATOR}${reservation.guid}`,
        label: [t("myReservations.cancelCardOption", { card: reservation.card.name }), statusText(reservation)]
          .filter(Boolean)
          .join(" · "),
      })),
    ];
  };

  return (
    <OptionSheet
      visible={!!group}
      title={group?.reservations[0]?.catalogName ?? t("myReservations.unknownCatalog")}
      options={group ? groupOptions(group) : []}
      emptyMessage={t("myReservations.noActions")}
      selected={[]}
      onSelect={runAction}
      onClose={onClose}
    />
  );
}
