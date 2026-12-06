import {
  SHARE_LINK_CREATION_RATE_LIMITED_ERROR_CODE,
  SHARE_LINK_CREATIONS_PER_SUBJECT_PER_HOUR,
  SHARE_LINK_LIMIT_REACHED_ERROR_CODE,
} from "./constants/monitor-links.constant";
import type { ShareLinkCreateResult } from "./interfaces/monitor-links.interface";

export class ShareLinkLimitReachedError extends Error {
  readonly maxShareLinks: number;

  constructor(message: string, maxShareLinks: number) {
    super(message);
    this.maxShareLinks = maxShareLinks;
  }
}

export class ShareLinkCreationRateLimitedError extends Error {
  readonly maxShareLinksPerHour: number;

  constructor(message: string, maxShareLinksPerHour: number) {
    super(message);
    this.maxShareLinksPerHour = maxShareLinksPerHour;
  }
}

export function throwIfShareLinkLimitReached(
  result: ShareLinkCreateResult<unknown>,
  maxShareLinks: number,
): void {
  if (result.errorCode === SHARE_LINK_LIMIT_REACHED_ERROR_CODE) {
    throw new ShareLinkLimitReachedError(result.message, maxShareLinks);
  }
  if (result.errorCode === SHARE_LINK_CREATION_RATE_LIMITED_ERROR_CODE) {
    throw new ShareLinkCreationRateLimitedError(result.message, SHARE_LINK_CREATIONS_PER_SUBJECT_PER_HOUR);
  }
}
