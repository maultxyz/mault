export type GuestClaimKind = "cardReservations" | "tradeOffers";

export type GuestClaims = Partial<Record<GuestClaimKind, string>>;
