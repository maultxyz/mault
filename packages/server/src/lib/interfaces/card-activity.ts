import type { CardMarketplaceListings } from "@magic-vault/shared";

export interface CardActivityCardRow {
  id: number;
  collectionId: number;
  scannedAt: Date;
  scannedByUserId: string | null;
  scannedByDeviceId: number | null;
  readyToListAt: Date | null;
  marketplaceListings: CardMarketplaceListings;
}

export interface StoredCardActivityRow {
  id: string;
  eventType: string;
  previousValue: unknown;
  nextValue: unknown;
  actorKind: string;
  userId: string | null;
  createdAt: Date;
}

export interface CardPriceChangeActivityRow {
  id: string;
  previousPrice: number | null;
  nextPrice: number | null;
  currency: string;
  ruleName: string | null;
  actorKind: string;
  userId: string | null;
  createdAt: Date;
}

export interface CardReservationActivityRow {
  id: number;
  status: string;
  createdAt: Date;
  closedAt: Date | null;
  closedByUserId: string | null;
}

export interface CardActivityNames {
  users: Map<string, string>;
  collections: Map<number, string>;
  locations: Map<number, string>;
  devices: Map<number, string>;
}

export interface CardActivitySources {
  card: CardActivityCardRow;
  stored: StoredCardActivityRow[];
  priceChanges: CardPriceChangeActivityRow[];
  reservations: CardReservationActivityRow[];
  canViewCosts: boolean;
}
