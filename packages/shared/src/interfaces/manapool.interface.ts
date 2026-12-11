import type {
  MANAPOOL_CONNECT_RESULTS,
  MANAPOOL_CONNECT_RETURN_TARGETS,
  MANAPOOL_ERROR_CODES,
  MANAPOOL_UPLOAD_SKIP_REASONS,
} from "../constants/manapool.constant";

export type ManapoolErrorCode = (typeof MANAPOOL_ERROR_CODES)[number];

export type ManapoolUploadSkipReason = (typeof MANAPOOL_UPLOAD_SKIP_REASONS)[number];

export type ManapoolConnectReturnTarget = (typeof MANAPOOL_CONNECT_RETURN_TARGETS)[number];

export type ManapoolConnectResult = (typeof MANAPOOL_CONNECT_RESULTS)[number];

export interface ManapoolConnection {
  username: string;
  connectedAt: string;
  linkExpiresAt: string;
  lastUploadedAt: string | null;
  lastErrorCode: ManapoolErrorCode | null;
  uploadedCopyCount: number;
  canImportOrders: boolean;
  receivesNewOrders: boolean;
  lastOrderImportedAt: string | null;
  importedOrderCount: number;
}

export interface ManapoolConnectionStatus {
  isConfigured: boolean;
  connection: ManapoolConnection | null;
  canManage: boolean;
}

export interface ManapoolAuthorizationRequest {
  returnTo: ManapoolConnectReturnTarget;
}

export interface ManapoolUploadRequest {
  scanIds?: string[];
}

export interface ManapoolRemovalRequest {
  scanIds: string[];
}

export interface ManapoolRemovalResult {
  status: ManapoolConnectionStatus;
  removedCopyCount: number;
  notListedCopyCount: number;
  changedCollectionGuids: string[];
  errorCode: ManapoolErrorCode | null;
}

export interface ManapoolAuthorization {
  authorizeUrl: string;
}

export interface ManapoolUploadSkipped {
  reason: ManapoolUploadSkipReason;
  count: number;
}

export interface ManapoolUploadResult {
  status: ManapoolConnectionStatus;
  uploadedCopyCount: number;
  skipped: ManapoolUploadSkipped[];
  delistedCopyCount: number;
  changedCollectionGuids: string[];
  errorCode: ManapoolErrorCode | null;
}

export interface ManapoolListingCheckResult {
  status: ManapoolConnectionStatus;
  delistedCopyCount: number;
  changedCollectionGuids: string[];
  errorCode: ManapoolErrorCode | null;
}

export interface ManapoolUploadNotice {
  key: string;
  count?: number;
}

export interface ManapoolUploadSummary {
  tone: "success" | "neutral" | "error";
  notices: ManapoolUploadNotice[];
}

export interface ManapoolOrderImportResult {
  status: ManapoolConnectionStatus;
  importedOrderCount: number;
  delistedCopyCount: number;
  changedCollectionGuids: string[];
  errorCode: ManapoolErrorCode | null;
}
