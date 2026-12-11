import { apiDelete, apiGet, apiPost } from "@/lib/api/client";
import type {
  ManapoolAuthorization,
  ManapoolAuthorizationRequest,
  ManapoolConnectionStatus,
  ManapoolListingCheckResult,
  ManapoolOrderImportResult,
  ManapoolRemovalRequest,
  ManapoolRemovalResult,
  ManapoolUploadRequest,
  ManapoolUploadResult,
  Result,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

export const manapoolKeys = {
  connection: (orgId: string | undefined) => ["manapool-connection", orgId] as const,
};

export const manapoolConnectionQueryOptions = (orgId: string | undefined, isReleased: boolean) =>
  queryOptions({
    queryKey: manapoolKeys.connection(orgId),
    queryFn: () =>
      apiGet<Result<ManapoolConnectionStatus>>("/api/manapool/connection").then(
        (r) => r.data ?? null,
      ),
    enabled: !!orgId && isReleased,
  });

export function startManapoolAuthorization(
  input: ManapoolAuthorizationRequest,
): Promise<Result<ManapoolAuthorization>> {
  return apiPost<Result<ManapoolAuthorization>>("/api/manapool/authorizations", input);
}

export function disconnectManapool(): Promise<Result<ManapoolConnectionStatus>> {
  return apiDelete<Result<ManapoolConnectionStatus>>("/api/manapool/connection");
}

export function uploadToManapool(input: ManapoolUploadRequest): Promise<Result<ManapoolUploadResult>> {
  return apiPost<Result<ManapoolUploadResult>>("/api/manapool/uploads", input);
}

export function importManapoolOrders(): Promise<Result<ManapoolOrderImportResult>> {
  return apiPost<Result<ManapoolOrderImportResult>>("/api/manapool/order-imports", {});
}

export function checkManapoolListings(): Promise<Result<ManapoolListingCheckResult>> {
  return apiPost<Result<ManapoolListingCheckResult>>("/api/manapool/listing-checks", {});
}

export function removeFromManapool(input: ManapoolRemovalRequest): Promise<Result<ManapoolRemovalResult>> {
  return apiPost<Result<ManapoolRemovalResult>>("/api/manapool/removals", input);
}

