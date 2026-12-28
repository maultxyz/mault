import type {
  CardReservationActiveStatus,
  CardReservationBulkAction,
  CardReservationRequest,
  CardReservationsChangedEvent,
  CollectedCardReservations,
  CreatedCardReservations,
  ReopenedCardReservations,
} from "@magic-vault/shared";
import type { cardReservations } from "../../db/schema";
import type { PublicCardBrowseScope } from "./public-cards";
import type { RestoredCard } from "./removed-cards";
import type { ShopCatalogClaims } from "./share-tokens";

export type CardReservationRow = typeof cardReservations.$inferSelect;

export interface ActiveCardReservationRow {
  id: number;
  collectionCardId: number;
  guestKeyHash: string;
  status: CardReservationActiveStatus;
  holdDays: number;
  holdExpiresAt: Date | null;
  cardExists: boolean;
}

export interface CardReservationSettlementPlan {
  unavailableIds: number[];
  expiredIds: number[];
  promotions: { id: number; holdStartedAt: Date; holdExpiresAt: Date }[];
}

export interface CreateCardReservationsInput {
  catalog: ShopCatalogClaims;
  scope: PublicCardBrowseScope;
  request: CardReservationRequest;
  guestKeyHash: string;
  guestUserId: string | null;
}

export type CreateCardReservationsResult =
  | {
      status: "created";
      requestGuid: string;
      created: CreatedCardReservations;
      changed: CardReservationsChangedEvent;
    }
  | { status: "card-not-found" }
  | { status: "already-reserved" }
  | { status: "queue-full" }
  | { status: "guest-limit-reached" }
  | { status: "account-required" };

export interface CancelGuestCardReservationInput {
  orgId: string;
  selection: CardReservationSelection;
  guestKeyHash: string | null;
  guestUserId: string | null;
}

export interface ClaimMyCardReservationsInput {
  guestUserId: string;
  guestKeyHash: string;
}

export interface CreateCardReservationPickInput {
  orgId: string;
  userId: string;
  requestGuid: string;
  name: string;
}

export type CardReservationSelection =
  | { kind: "reservation"; reservationGuid: string }
  | { kind: "request"; requestGuid: string };

export interface CloseCardReservationsInput {
  orgId: string;
  userId: string;
  selection: CardReservationSelection;
}

export interface CollectedCardReservationsResult {
  status: "collected";
  collected: CollectedCardReservations;
  removedCards: { scanId: string; collectionGuid: string }[];
  imageKeys: (string | null)[];
}

export type CollectCardReservationsResult =
  | CollectedCardReservationsResult
  | { status: "not-found" }
  | { status: "not-holder" }
  | { status: "card-gone" };

export type ReopenCardReservationsResult =
  | { status: "reopened"; reopened: ReopenedCardReservations; restoredCards: RestoredCard[] }
  | { status: "not-found" }
  | { status: "collection-gone" }
  | { status: "cards-unavailable" };

export interface CardReservationBulkActionInput {
  action: CardReservationBulkAction;
  orgId: string;
  userId: string;
  requestGuids: string[];
}

export interface CardReservationBulkActionOutcome {
  updatedCount: number;
  collected: CollectedCardReservationsResult[];
  restoredCards: RestoredCard[];
}
