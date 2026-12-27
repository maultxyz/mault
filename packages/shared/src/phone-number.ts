import { isSupportedCountry, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import type { OrgProfileInput } from "./interfaces/org-profiles.interface";
import { PHONE_REGION_BY_LANGUAGE } from "./constants/phone-number.constant";

function phoneRegionOfLocale(locale: string): CountryCode | undefined {
  const region =
    /[-_]([A-Z]{2})(?![A-Za-z])/.exec(locale)?.[1] ??
    PHONE_REGION_BY_LANGUAGE[locale.slice(0, 2).toLowerCase()];
  return region && isSupportedCountry(region) ? region : undefined;
}

export function formatPhoneNumber(value: string, locale: string): string {
  const typed = value.trim();
  const phoneNumber = parsePhoneNumberFromString(typed, phoneRegionOfLocale(locale));
  if (!phoneNumber?.isPossible()) return typed;
  return typed.startsWith("+") ? phoneNumber.formatInternational() : phoneNumber.formatNational();
}

export function formatDevicePhoneNumber(value: string): string {
  return formatPhoneNumber(value, Intl.DateTimeFormat().resolvedOptions().locale);
}

export function withFormattedContactPhone(input: OrgProfileInput): OrgProfileInput {
  if (!input.contact) return input;
  return {
    ...input,
    contact: { ...input.contact, phone: formatDevicePhoneNumber(input.contact.phone) },
  };
}
