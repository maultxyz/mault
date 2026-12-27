import type { PublicCardsSource } from "@/lib/interfaces/public-cards";
import type {
  CardReservation,
  CardReservationCard,
  CardReservationRequestGroup,
  MyCardReservation,
  PublicCard,
  PublicCardReservation,
} from "@magic-vault/shared";
import type { SelectToggleOptions } from "@/lib/interfaces/cards";
import type { ReactNode } from "react";

export interface CardReservationsContextValue {
  holdDays: number;
  requiresAccount: boolean;
  isKiosk: boolean;
  cart: PublicCard[];
  isInCart: (scanId: string) => boolean;
  toggleInCart: (entry: PublicCard) => void;
  removeFromCart: (scanId: string) => void;
  clearCart: () => void;
  openComposer: () => void;
  mine: PublicCardReservation[];
  activeMineCount: number;
  queueLengthOf: (scanId: string) => number;
  myReservationFor: (scanId: string) => PublicCardReservation | null;
  cancel: (target: GuestCardReservationCancelTarget) => void;
  isCancelling: (target: GuestCardReservationCancelTarget) => boolean;
}

export interface CardReservationsProviderProps {
  source: PublicCardsSource;
  holdDays: number;
  requiresAccount: boolean;
  isKiosk: boolean;
  onOpenComposer: () => void;
  children: ReactNode;
}

export interface ReservationComposerPageProps {
  source: PublicCardsSource;
  sourceName: string;
  showsPrices: boolean;
  isVisible: boolean;
  onBack: () => void;
  onOpenCard: (scanId: string) => void;
}

export interface GuestCardReservationListProps {
  onOpenCard: (scanId: string) => void;
}

export interface CardReservationsHeaderButtonProps {
  isIconOnly?: boolean;
}

export interface CardReservationTileBadgeProps {
  scanId: string;
}

export interface CardReservationQuickToggleProps {
  entry: PublicCard;
}

export interface ReserveCardSectionProps {
  entry: PublicCard;
}

export interface CardReservationCardSummaryProps {
  card: CardReservationCard;
}

export type CardReservationActionTarget =
  | { kind: "reservation"; reservation: CardReservation; group: CardReservationRequestGroup }
  | { kind: "request"; group: CardReservationRequestGroup };

export interface CardReservationActionHandlers {
  canAct: boolean;
  busyKey: string | null;
  onCollect: (target: CardReservationActionTarget) => void;
  onRelease: (target: CardReservationActionTarget) => void;
  onCreatePick: (group: CardReservationRequestGroup) => void;
  onReopen?: (target: CardReservationActionTarget) => void;
}

export interface CardReservationRowProps extends CardReservationActionHandlers {
  reservation: CardReservation;
  group: CardReservationRequestGroup;
  showsCardActions: boolean;
}

export interface CardReservationGroups {
  groups: CardReservationRequestGroup[];
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
}

export interface CheckedCardReservations {
  checkedGroups: CardReservationRequestGroup[];
  checkedGuids: ReadonlySet<string>;
  toggle: (requestGuid: string, options: SelectToggleOptions) => void;
  clear: () => void;
}

export interface CardReservationCheckHandlers {
  checkedGuids?: ReadonlySet<string>;
  onToggleChecked?: (requestGuid: string, options: SelectToggleOptions) => void;
}

export interface CardReservationCheckboxProps {
  group: CardReservationRequestGroup;
  checkedGuids: ReadonlySet<string>;
  onToggle: (requestGuid: string, options: SelectToggleOptions) => void;
}

export interface CardReservationSelectionBarProps {
  checkedGroups: CardReservationRequestGroup[];
  isBusy: boolean;
  onPickTogether: (groups: CardReservationRequestGroup[]) => void;
  onClear: () => void;
  className?: string;
}

export interface CardReservationRequestCardProps
  extends CardReservationActionHandlers,
    CardReservationCheckHandlers {
  group: CardReservationRequestGroup;
}

export interface CardReservationRequestDetailProps extends CardReservationActionHandlers {
  group: CardReservationRequestGroup;
}

export interface CardReservationRequestActionsProps
  extends Omit<CardReservationActionHandlers, "canAct" | "onReopen"> {
  group: CardReservationRequestGroup;
}

export interface CardReservationNextStepProps
  extends Pick<CardReservationActionHandlers, "busyKey" | "onReopen"> {
  group: CardReservationRequestGroup;
}

export interface CardReservationReopenButtonProps
  extends Pick<CardReservationActionHandlers, "busyKey" | "onReopen"> {
  group: CardReservationRequestGroup;
}

export interface CardReservationRequestSectionProps
  extends CardReservationActionHandlers,
    CardReservationCheckHandlers {
  title: string;
  description?: string;
  groups: CardReservationRequestGroup[];
}

export type CardReservationConfirmation = {
  action: "collect" | "release" | "reopen";
  target: CardReservationActionTarget;
} | null;

export interface CardReservationConfirmText {
  title: string;
  description: string;
  confirmLabel: string;
  success: string;
}

export interface CardReservationRequestListProps extends CardReservationCheckHandlers {
  title: string;
  groups: CardReservationRequestGroup[];
  selectedRequestGuid: string | null;
  showsStage?: boolean;
  onSelect: (requestGuid: string) => void;
}

export interface MyCardReservationTileProps {
  reservation: MyCardReservation;
  isNew: boolean;
  isCancelling: boolean;
  onCancel: (target: GuestCardReservationCancelTarget) => void;
}

export interface MyCardReservationRequestProps {
  requestGuid: string;
  reservations: MyCardReservation[];
  newGuids: ReadonlySet<string>;
  headingLevel?: "h2" | "h3";
  hasStickyHeader?: boolean;
}

export interface MyCardReservationTilesProps {
  title?: string;
  reservations: MyCardReservation[];
  newGuids: ReadonlySet<string>;
}

export interface MyCardReservationTraySectionProps {
  alerts: MyCardReservation[];
  onNavigate: () => void;
}

export type GuestCardReservationCancelTarget =
  | { kind: "reservation"; reservationGuid: string }
  | { kind: "request"; requestGuid: string };

export interface GuestReservationRequestHeaderProps {
  reservations: PublicCardReservation[];
  title: string;
  headingLevel?: "h3" | "h4";
  isCancellingAll: boolean;
  onCancelAll: () => void;
  actions?: ReactNode;
}

export interface ReservationRequestsTraySectionProps {
  groups: CardReservationRequestGroup[];
  onNavigate: () => void;
}

export interface ReservationCartCardProps {
  entry: PublicCard;
  queueLength: number;
  holdDays: number;
  price: number | null;
  showsPrices: boolean;
  onRemove: () => void;
}
