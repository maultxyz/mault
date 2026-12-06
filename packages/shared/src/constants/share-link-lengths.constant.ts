import type { ShareLinkLengths } from "../interfaces/share-link-lengths.interface";
import { MONITOR_LINK_EXPIRY_DAYS } from "./monitor-links.constant";

export const DEFAULT_TRADE_LINK_HOUR_OPTIONS = [1];
export const DEFAULT_RESTRICTED_SHARE_LINK_HOUR_OPTIONS = [1];
export const SHARE_LINK_HOURS_MAX = 720;
export const SHARE_LINK_HOUR_OPTIONS_MAX = 6;
export const MONITOR_LINK_EXPIRY_DAYS_MAX = 365;
export const MONITOR_LINK_EXPIRY_OPTIONS_MAX = 6;
export const HOURS_PER_DAY = 24;
export const SHARE_LINK_LENGTH_OPTIONS_TEXT_SEPARATOR = /[\s,]+/;
export const SHARE_LINK_LENGTH_OPTIONS_TEXT_JOINER = ", ";
export const DEFAULT_SHARE_LINK_LENGTHS: ShareLinkLengths = {
  tradeLinkHourOptions: [...DEFAULT_TRADE_LINK_HOUR_OPTIONS],
  restrictedShareLinkHourOptions: [...DEFAULT_RESTRICTED_SHARE_LINK_HOUR_OPTIONS],
  monitorLinkExpiryDays: [...MONITOR_LINK_EXPIRY_DAYS],
};
