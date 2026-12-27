import {
  MONITOR_LINK_EXPIRY_DAYS_MAX,
  SHARE_LINK_HOURS_MAX,
  SHARE_LINK_LENGTH_OPTIONS_TEXT_JOINER,
} from "./constants/share-link-lengths.constant";
import type {
  AdminAppSettings,
  AppSettingsFormValues,
  ShareLinkLengthsFormValues,
} from "./interfaces/app-settings.interface";
import type { ShareLinkLengths } from "./interfaces/share-link-lengths.interface";
import { parseShareLinkLengthOptionsText } from "./share-link-lengths";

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

export function appSettingsToFormValues(settings: AdminAppSettings): AppSettingsFormValues {
  return {
    ...shareLinkLengthsToFormValues(settings.shareLinkLengths),
    shortLinkDomains: settings.shortLinkDomains,
    storageLocationsPerOrg: settings.limits.storageLocationsPerOrg,
    dataSections: settings.dataSections,
    visionWork: settings.visionWork,
    showsMatchConfidence: settings.showsMatchConfidence,
  };
}

export function appSettingsFromFormValues(values: AppSettingsFormValues): AdminAppSettings {
  return {
    shareLinkLengths: shareLinkLengthsFromFormValues(values),
    shortLinkDomains: values.shortLinkDomains,
    limits: { storageLocationsPerOrg: values.storageLocationsPerOrg },
    dataSections: values.dataSections,
    visionWork: values.visionWork,
    showsMatchConfidence: values.showsMatchConfidence,
  };
}
