import {
  ORG_ACCESS_LOCK_ERROR_CODES,
  ORG_ACCESS_LOCK_HTTP_STATUS,
} from "./constants/plans.constant";
import type {
  OrgAccessLock,
  OrgAccessLockCode,
  OrgAccessLockErrorBody,
} from "./interfaces/plans.interface";

export class OrgAccessLockError extends Error {
  readonly code: OrgAccessLockCode;
  readonly limit: number;

  constructor(code: OrgAccessLockCode, limit: number) {
    super(`This organization is locked for you (${code}, limit ${limit}).`);
    this.name = "OrgAccessLockError";
    this.code = code;
    this.limit = limit;
  }
}

function isOrgAccessLockCode(code: unknown): code is OrgAccessLockCode {
  return (ORG_ACCESS_LOCK_ERROR_CODES as readonly unknown[]).includes(code);
}

async function readOrgAccessLockBody(
  res: Response,
): Promise<Omit<OrgAccessLock, "orgId"> | null> {
  if (res.status !== ORG_ACCESS_LOCK_HTTP_STATUS) return null;
  const body = (await res
    .clone()
    .json()
    .catch(() => null)) as Partial<OrgAccessLockErrorBody> | null;
  const code = body?.code;
  if (!isOrgAccessLockCode(code)) return null;
  return { code, limit: typeof body?.limit === "number" ? body.limit : 0 };
}

export async function readOrgAccessLock(
  res: Response,
  orgId: string,
): Promise<OrgAccessLock | null> {
  const lock = await readOrgAccessLockBody(res);
  return lock ? { orgId, ...lock } : null;
}

export async function throwIfOrgAccessLocked(res: Response): Promise<void> {
  const lock = await readOrgAccessLockBody(res);
  if (lock) throw new OrgAccessLockError(lock.code, lock.limit);
}

export function isSameOrgAccessLock(
  current: OrgAccessLock | null,
  next: OrgAccessLock,
): boolean {
  return (
    current?.orgId === next.orgId &&
    current.code === next.code &&
    current.limit === next.limit
  );
}
