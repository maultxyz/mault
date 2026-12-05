import { SHARE_LINK_LIMIT_REACHED_ERROR_CODE } from "./constants/monitor-links.constant";
import type { ShareLinkCreateResult } from "./interfaces/monitor-links.interface";

export class ShareLinkLimitReachedError extends Error {
  constructor(
    message: string,
    readonly maxShareLinks: number,
  ) {
    super(message);
  }
}

export function throwIfShareLinkLimitReached(
  result: ShareLinkCreateResult<unknown>,
  maxShareLinks: number,
): void {
  if (result.errorCode === SHARE_LINK_LIMIT_REACHED_ERROR_CODE) {
    throw new ShareLinkLimitReachedError(result.message, maxShareLinks);
  }
}
