import type {
  CardCondition,
  ManapoolConnectReturnTarget,
  ManapoolErrorCode,
  ManapoolUploadSkipped,
  ScannedCard,
} from "@magic-vault/shared";

export interface ManapoolOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface ManapoolPendingAuthorization {
  orgId: string;
  userId: string;
  codeVerifier: string;
  returnTo: ManapoolConnectReturnTarget;
  expiresAt: number;
}

export interface ManapoolTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
}

export interface ManapoolTokens {
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
}

export interface ManapoolAccount {
  username: string;
}

export type ManapoolFinishId = "NF" | "FO" | "EF";

export type ManapoolProductIdKind = "tcgplayer_id" | "scryfall_id";

export interface ManapoolCopy {
  scanId: string;
  card: ScannedCard;
  price: number | null;
}

export interface ManapoolListingDraft {
  key: string;
  idKind: ManapoolProductIdKind;
  productId: string;
  languageId: string;
  finishId: ManapoolFinishId;
  conditionId: CardCondition;
  priceCents: number;
  cardIds: string[];
}

export interface ManapoolListingPlan {
  listings: ManapoolListingDraft[];
  skipped: ManapoolUploadSkipped[];
}

export interface ManapoolInventoryUpdateItem {
  tcgplayer_id?: number;
  scryfall_id?: string;
  language_id: string;
  finish_id: ManapoolFinishId;
  condition_id: CardCondition;
  price_cents: number;
  quantity: number;
}

export interface ManapoolInventoryListItem {
  quantity: number;
  product: {
    single: {
      scryfall_id: string | null;
      tcgplayer_id: number | null;
      language_id: string;
      condition_id: string;
      finish_id: string;
    } | null;
  };
}

export interface ManapoolInventoryPage {
  inventory: ManapoolInventoryListItem[];
  pagination: { next_cursor: string | null };
}

export interface ManapoolSentListings {
  uploadedCardIds: string[];
  errorCode: ManapoolErrorCode | null;
}

export type ManapoolReadyCopies =
  | { kind: "needsUsdPricing" }
  | { kind: "planned"; plan: ManapoolListingPlan };

export interface ManapoolOrderSummary {
  id: string;
  created_at: string;
}

export interface ManapoolOrderPage {
  orders: ManapoolOrderSummary[];
  pagination: { next_cursor: string | null };
}

export interface ManapoolOrderSingle {
  tcgplayer_id: number | null;
  name: string;
  set: string;
  number: string;
  language_id: string;
  condition_id: string;
  finish_id: string;
}

export interface ManapoolOrderItem {
  product_type: string;
  product: { single: ManapoolOrderSingle | null };
  quantity_to_ship: number;
  price_cents: number;
}

export interface ManapoolOrder {
  id: string;
  created_at: string;
  label: string;
  items: ManapoolOrderItem[];
}

export interface ManapoolWebhookRegistration {
  id: string;
  secret: string;
}

export interface ManapoolWebhookSignatureInput {
  secret: string;
  timestamp: string | undefined;
  signature: string | undefined;
  rawBody: string;
  nowSeconds: number;
}
