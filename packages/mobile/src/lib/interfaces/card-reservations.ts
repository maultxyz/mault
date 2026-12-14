import type { MyCardReservation } from "@magic-vault/shared";

export interface MyCardReservationGroup {
  requestGuid: string;
  reservations: MyCardReservation[];
}

export type MyCardReservationCancelTarget =
  | { kind: "reservation"; reservationGuid: string }
  | { kind: "request"; requestGuid: string };

export interface MyCardReservationActionsSheetProps {
  group: MyCardReservationGroup | null;
  onClose: () => void;
}

export interface MyCardReservationAlertsProps {
  alerts: MyCardReservation[];
  onOpenReservations: () => void;
}

export interface CardReservationGroupsSkeletonProps {
  groupCount: number;
  cardsPerGroup: number;
}
