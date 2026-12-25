import { z } from "zod";
import {
  MONITOR_LINK_EXPIRY_DAYS_MAX,
  MONITOR_LINK_EXPIRY_OPTIONS_MAX,
  SHARE_LINK_HOUR_OPTIONS_MAX,
  SHARE_LINK_HOURS_MAX,
} from "../constants/share-link-lengths.constant";
import { formValidationMessage } from "../form-validation";
import type { FormValidationMessageKey } from "../interfaces/form-validation.interface";
import { parseShareLinkLengthOptionsText } from "../share-link-lengths";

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

function lengthOptionsTextSchema(
  maxValue: number,
  maxOptions: number,
  invalidMessageKey: FormValidationMessageKey,
) {
  return z.string().superRefine((text, context) => {
    const values = parseShareLinkLengthOptionsText(text, maxValue);
    if (!values) {
      context.addIssue({
        code: "custom",
        message: formValidationMessage(invalidMessageKey, { max: maxValue }),
      });
    } else if (values.length > maxOptions) {
      context.addIssue({
        code: "custom",
        message: formValidationMessage("expiryDaysTooMany", { max: maxOptions }),
      });
    }
  });
}

export const shareLinkLengthsFormSchema = z.object({
  tradeLinkHoursText: lengthOptionsTextSchema(
    SHARE_LINK_HOURS_MAX,
    SHARE_LINK_HOUR_OPTIONS_MAX,
    "expiryHoursInvalid",
  ),
  restrictedShareLinkHoursText: lengthOptionsTextSchema(
    SHARE_LINK_HOURS_MAX,
    SHARE_LINK_HOUR_OPTIONS_MAX,
    "expiryHoursInvalid",
  ),
  monitorLinkExpiryDaysText: lengthOptionsTextSchema(
    MONITOR_LINK_EXPIRY_DAYS_MAX,
    MONITOR_LINK_EXPIRY_OPTIONS_MAX,
    "expiryDaysInvalid",
  ),
});
