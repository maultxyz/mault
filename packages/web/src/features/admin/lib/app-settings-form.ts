import type { AdminAppSettings } from "@magic-vault/shared";
import {
  shareLinkLengthsFromFormValues,
  shareLinkLengthsToFormValues,
} from "@/features/admin/lib/share-link-lengths-form";
import type { AppSettingsFormValues } from "@/schemas/app-settings.schema";

export function appSettingsToFormValues(settings: AdminAppSettings): AppSettingsFormValues {
  return {
    ...shareLinkLengthsToFormValues(settings.shareLinkLengths),
    shortLinkDomains: settings.shortLinkDomains,
    storageLocationsPerOrg: settings.limits.storageLocationsPerOrg,
    dataSections: settings.dataSections,
    visionWork: settings.visionWork,
  };
}

export function appSettingsFromFormValues(values: AppSettingsFormValues): AdminAppSettings {
  return {
    shareLinkLengths: shareLinkLengthsFromFormValues(values),
    shortLinkDomains: values.shortLinkDomains,
    limits: { storageLocationsPerOrg: values.storageLocationsPerOrg },
    dataSections: values.dataSections,
    visionWork: values.visionWork,
  };
}
