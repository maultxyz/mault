import { z } from "zod";
import {
  MONITOR_LINK_EXPIRY_DAYS_MAX,
  MONITOR_LINK_EXPIRY_OPTIONS_MAX,
  SHARE_LINK_HOUR_OPTIONS_MAX,
  SHARE_LINK_HOURS_MAX,
} from "../constants/share-link-lengths.constant";
import { formValidationMessage } from "../form-validation";

export const shareLinkHourOptionsSchema = z
  .array(z.number().int().min(1).max(SHARE_LINK_HOURS_MAX))
  .min(1)
  .max(SHARE_LINK_HOUR_OPTIONS_MAX)
  .refine((hours) => new Set(hours).size === hours.length);

export const monitorLinkExpiryDaysSchema = z
  .array(z.number().int().min(1).max(MONITOR_LINK_EXPIRY_DAYS_MAX))
  .min(1)
  .max(MONITOR_LINK_EXPIRY_OPTIONS_MAX)
  .refine((days) => new Set(days).size === days.length);

export const shareLinkLengthsSchema = z.object({
  tradeLinkHourOptions: shareLinkHourOptionsSchema,
  restrictedShareLinkHourOptions: shareLinkHourOptionsSchema,
  monitorLinkExpiryDays: monitorLinkExpiryDaysSchema,
});
