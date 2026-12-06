import {
  formValidationMessage,
  MONITOR_LINK_EXPIRY_DAYS_MAX,
  MONITOR_LINK_EXPIRY_OPTIONS_MAX,
  parseShareLinkLengthOptionsText,
  SHARE_LINK_HOUR_OPTIONS_MAX,
  SHARE_LINK_HOURS_MAX,
  type FormValidationMessageKey,
} from "@magic-vault/shared";
import { z } from "zod";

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

export type ShareLinkLengthsFormValues = z.infer<typeof shareLinkLengthsFormSchema>;
