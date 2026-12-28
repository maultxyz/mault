import { appSettingsToFormValues } from "../app-settings-form";
import type {
  AppSettingsFormValues,
  AppSettingsSection,
  ShareLinkLengthOptionField,
} from "../interfaces/app-settings.interface";
import {
  DEFAULT_APP_LIMITS,
  DEFAULT_DATA_SECTIONS,
  DEFAULT_SHOWS_MATCH_CONFIDENCE,
  DEFAULT_VISION_WORK_LOCATIONS,
} from "./app-settings.constant";
import {
  DEFAULT_SHARE_LINK_LENGTHS,
  MONITOR_LINK_EXPIRY_DAYS_MAX,
  MONITOR_LINK_EXPIRY_OPTIONS_MAX,
  SHARE_LINK_HOUR_OPTIONS_MAX,
  SHARE_LINK_HOURS_MAX,
} from "./share-link-lengths.constant";
import { DEFAULT_SHORT_LINK_DOMAIN_CHOICES } from "./short-link-domains.constant";

export const EMPTY_APP_SETTINGS_FORM: AppSettingsFormValues = appSettingsToFormValues({
  shareLinkLengths: DEFAULT_SHARE_LINK_LENGTHS,
  shortLinkDomains: DEFAULT_SHORT_LINK_DOMAIN_CHOICES,
  limits: DEFAULT_APP_LIMITS,
  dataSections: DEFAULT_DATA_SECTIONS,
  visionWork: DEFAULT_VISION_WORK_LOCATIONS,
  showsMatchConfidence: DEFAULT_SHOWS_MATCH_CONFIDENCE,
});
export const SHARE_LINK_LENGTH_OPTION_FIELDS: readonly ShareLinkLengthOptionField[] = [
  {
    name: "tradeLinkHoursText",
    copyKey: "tradeLinkHours",
    maxValue: SHARE_LINK_HOURS_MAX,
    maxOptions: SHARE_LINK_HOUR_OPTIONS_MAX,
  },
  {
    name: "restrictedShareLinkHoursText",
    copyKey: "restrictedShareLinkHours",
    maxValue: SHARE_LINK_HOURS_MAX,
    maxOptions: SHARE_LINK_HOUR_OPTIONS_MAX,
  },
  {
    name: "monitorLinkExpiryDaysText",
    copyKey: "monitorLinkExpiryDays",
    maxValue: MONITOR_LINK_EXPIRY_DAYS_MAX,
    maxOptions: MONITOR_LINK_EXPIRY_OPTIONS_MAX,
  },
];
export const APP_SETTINGS_SECTION_FIELDS: Record<
  AppSettingsSection,
  readonly (keyof AppSettingsFormValues)[]
> = {
  shareLinks: SHARE_LINK_LENGTH_OPTION_FIELDS.map((field) => field.name),
  shortLinkDomains: ["shortLinkDomains"],
  limits: ["storageLocationsPerOrg"],
  dataSections: ["dataSections"],
  visionWork: ["visionWork"],
  matchConfidence: ["showsMatchConfidence"],
};
