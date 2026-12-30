import { queryOptions } from "@tanstack/react-query";
import type {
  ManapoolAuthorization,
  ManapoolConnectionStatus,
  ManapoolListingCheckResult,
  ManapoolOrderImportResult,
  ManapoolRemovalResult,
  ManapoolUploadResult,
  Result,
} from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, unwrap } from "@/lib/api/client";

export const manapoolConnectionQueryOptions = (orgId: string | null, isReleased: boolean) =>
  queryOptions({
    queryKey: ["manapool-connection", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<ManapoolConnectionStatus>>("/api/manapool/connection")),
    enabled: !!orgId && isReleased,
  });

export function startManapoolAuthorization(): Promise<ManapoolAuthorization> {
  return unwrap(apiPost<Result<ManapoolAuthorization>>("/api/manapool/authorizations", { returnTo: "app" }));
}

export function disconnectManapool(): Promise<ManapoolConnectionStatus> {
  return unwrap(apiDelete<Result<ManapoolConnectionStatus>>("/api/manapool/connection"));
}

export function uploadToManapool(scanIds: string[] | null): Promise<ManapoolUploadResult> {
  return unwrap(apiPost<Result<ManapoolUploadResult>>("/api/manapool/uploads", scanIds ? { scanIds } : {}));
}

export function importManapoolOrders(): Promise<ManapoolOrderImportResult> {
  return unwrap(apiPost<Result<ManapoolOrderImportResult>>("/api/manapool/order-imports", {}));
}

export function checkManapoolListings(): Promise<ManapoolListingCheckResult> {
  return unwrap(apiPost<Result<ManapoolListingCheckResult>>("/api/manapool/listing-checks", {}));
}

export function removeFromManapool(scanIds: string[]): Promise<ManapoolRemovalResult> {
  return unwrap(apiPost<Result<ManapoolRemovalResult>>("/api/manapool/removals", { scanIds }));
}

