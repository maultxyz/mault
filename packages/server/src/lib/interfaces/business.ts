import type {
  BusinessSettings,
  EmployeeTitleSettings,
  AccuracySampleResult,
  ActivityAction,
  DeviceAlertType,
  BulkJob,
} from "@magic-vault/shared";

export interface ActivityLogInput {
  action: ActivityAction;
  summary?: string | null;
  details?: Record<string, unknown> | null;
  occurredAt?: Date;
}

export interface DeviceAlertInput {
  orgId: string;
  deviceGuid: string | null;
  type: DeviceAlertType;
  title: string;
  description: string;
  collectionGuid?: string;
}

export interface IntakeLotRow {
  id: number;
  guid: string | null;
  collectionId: number;
  sourceType: string;
  destinationLocationId: number | null;
  destinationLocationGuid: string | null;
  destinationLocationName: string | null;
  ownsCollection: boolean;
  customerName: string;
  customerContact: string | null;
  notes: string | null;
  status: string;
  payoutMethod: string | null;
  marketTotal: number | null;
  cashOffer: number | null;
  creditOffer: number | null;
  paidTotal: number | null;
  cardCount: number | null;
  createdByUserId: string | null;
  closedByUserId: string | null;
  acceptedAt: Date | null;
  closedAt: Date | null;
  bulkJob: BulkJob | null;
  createdAt: Date;
  collectionGuid: string | null;
  collectionName: string;
  collectionDeleted: boolean;
  collectionGameGuid: string | null;
  collectionGameName: string | null;
}

export interface PullSheetRow {
  scan_id: string;
  card: unknown;
  is_foil: boolean;
  condition: string;
  bin_number: number | null;
  location_position: number | null;
  location_batch_size: number | null;
  collection_guid: string;
  collection_name: string;
  collection_lang: string;
  game_key: string | null;
  language: string | null;
  location_name: string | null;
  location_guid: string | null;
}

export interface SoldCardRow {
  scan_id: string;
  card_id: string;
  game_key: string | null;
  lang: string | null;
  language: string | null;
  name: string;
  set_code: string | null;
  collector_number: string | null;
  is_foil: boolean;
  condition: string;
  cardmarket_condition?: string | null;
  acquisition_cost: number | null;
  acquisition_currency: string | null;
  intake_lot_id: number | null;
  image_key: string | null;
  back_image_key: string | null;
  collection_guid: string;
  collection_name: string;
}

export interface DeletedSoldCardRow extends SoldCardRow {
  row_id: number | string;
}

export interface InventoryRow {
  guid: string;
  name: string;
  card_count: number;
  market_value: number;
  cost_basis: number;
  costed_cards: number;
  costed_market_value: number;
}

export interface AcquisitionCostUpdate {
  orgId: string;
  currency: string;
  acquiredAt: Date;
  rows: { scanId: string; cost: number | null }[];
}

export type BusinessResult =
  | { success: true; data: unknown; message?: string }
  | { success: false; message: string; upgradeRequired?: boolean };

export interface StoredAccuracySample {
  scanId: string;
  result: AccuracySampleResult | null;
}

export interface IntakeLotCardPrice {
  lotId: number;
  scanId: string;
  marketPrice: number | null;
  manualOffer: number | null;
}

export interface IntakeLotPriceGroup {
  lotId: number;
  marketPrice: number | null;
  manualOffer: number | null;
  copyCount: number;
}

export interface OrderSubstituteCandidateRow {
  scan_id: string;
  set_code: string | null;
  set_name: string | null;
  collector_number: string | null;
  condition: string | null;
  is_foil: boolean;
  language: string | null;
}

export interface SaleQueryRow {
  guid: string;
  sold_at: Date | string;
  card_id: string;
  game_key: string | null;
  lang: string | null;
  image_url: string | null;
  card_name: string;
  set_code: string | null;
  collector_number: string | null;
  is_foil: boolean;
  condition: string;
  language: string | null;
  sale_price: number | string | null;
  acquisition_cost: number | string | null;
  currency: string;
  collection_name: string | null;
  order_id: number | null;
  order_guid: string | null;
  sold_through: string | null;
  buy_guid: string | null;
  buy_name: string | null;
}

export interface StoredBusinessSettings extends BusinessSettings {
  employeeTitles: EmployeeTitleSettings;
}

export interface AssignableEmployee {
  userId: string;
  name: string;
}
