import {
  MONITOR_LINK_EXPIRY_DAYS_MAX,
  parseShareLinkLengthOptionsText,
  SHARE_LINK_HOURS_MAX,
  SHARE_LINK_LENGTH_OPTIONS_TEXT_JOINER,
  type ShareLinkLengths,
} from "@magic-vault/shared";
import type { ShareLinkLengthsFormValues } from "@/schemas/share-link-lengths.schema";

export function shareLinkLengthsToFormValues(
  lengths: ShareLinkLengths,
): ShareLinkLengthsFormValues {
  return {
    tradeLinkHoursText: lengths.tradeLinkHourOptions.join(SHARE_LINK_LENGTH_OPTIONS_TEXT_JOINER),
    restrictedShareLinkHoursText: lengths.restrictedShareLinkHourOptions.join(
      SHARE_LINK_LENGTH_OPTIONS_TEXT_JOINER,
    ),
    monitorLinkExpiryDaysText: lengths.monitorLinkExpiryDays.join(
      SHARE_LINK_LENGTH_OPTIONS_TEXT_JOINER,
    ),
  };
}

export function shareLinkLengthsFromFormValues(
  values: ShareLinkLengthsFormValues,
): ShareLinkLengths {
  return {
    tradeLinkHourOptions:
      parseShareLinkLengthOptionsText(values.tradeLinkHoursText, SHARE_LINK_HOURS_MAX) ?? [],
    restrictedShareLinkHourOptions:
      parseShareLinkLengthOptionsText(values.restrictedShareLinkHoursText, SHARE_LINK_HOURS_MAX) ??
      [],
    monitorLinkExpiryDays:
      parseShareLinkLengthOptionsText(
        values.monitorLinkExpiryDaysText,
        MONITOR_LINK_EXPIRY_DAYS_MAX,
      ) ?? [],
  };
}
