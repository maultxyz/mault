import type { z } from "zod";
import type {
  signUpFormSchema,
  updateNameFormSchema,
  feederTestFormSchema,
  changeEmailFormSchema,
  changePasswordFormSchema,
  createCollectionFormSchema,
  newCollectionFormSchema,
  editCollectionFormSchema,
  organizationNameFormSchema,
  organizationInviteFormSchema,
  orgApiKeyFormSchema,
  personalApiKeyFormSchema,
  verifyEmailFormSchema,
  syncApiKeyFormSchema,
  emptyBinLocationSchema,
  storageLocationNameFormSchema,
  storageLocationSeriesFormSchema,
  storageLocationBulkSizesFormSchema,
  storagePickListFormSchema,
  scanDraftFormSchema,
  discordSettingsDraftFormSchema,
  notificationRuleFormSchema,
  webhookFormSchema,
  shopCatalogFormSchema,
  orgSettingsDraftFormSchema,
  soundRulesDraftFormSchema,
  soundRuleFormSchema,
  soundClipNameFormSchema,
  ledRulesDraftFormSchema,
  ledRuleFormSchema,
} from "../schemas/forms.schema";
import type {
  customShortLinkFormSchema,
  customShortLinkUpdateSchema,
} from "../schemas/shortener.schema";

export type UpdateNameFormValues = z.infer<typeof updateNameFormSchema>;

export type SignUpFormValues = z.infer<typeof signUpFormSchema>;
export type ChangeEmailFormValues = z.infer<typeof changeEmailFormSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>;
export type CreateCollectionFormValues = z.infer<typeof createCollectionFormSchema>;
export type NewCollectionFormValues = z.infer<typeof newCollectionFormSchema>;
export type EditCollectionFormValues = z.infer<typeof editCollectionFormSchema>;
export type OrganizationNameFormValues = z.infer<typeof organizationNameFormSchema>;
export type OrganizationInviteFormValues = z.infer<typeof organizationInviteFormSchema>;
export type OrgApiKeyFormValues = z.infer<typeof orgApiKeyFormSchema>;

export type PersonalApiKeyFormValues = z.infer<typeof personalApiKeyFormSchema>;

export type VerifyEmailFormValues = z.infer<typeof verifyEmailFormSchema>;
export type SyncApiKeyFormValues = z.infer<typeof syncApiKeyFormSchema>;
export type EmptyBinLocationFormValues = z.infer<typeof emptyBinLocationSchema>;
export type StorageLocationNameFormValues = z.infer<typeof storageLocationNameFormSchema>;
export type StorageLocationSeriesFormValues = z.infer<typeof storageLocationSeriesFormSchema>;
export type StorageLocationBulkSizesFormValues = z.infer<typeof storageLocationBulkSizesFormSchema>;
export type ScanDraftFormValues = z.infer<typeof scanDraftFormSchema>;
export type DiscordSettingsDraftFormValues = z.infer<typeof discordSettingsDraftFormSchema>;
export type NotificationRuleFormValues = z.infer<typeof notificationRuleFormSchema>;
export type WebhookFormValues = z.infer<typeof webhookFormSchema>;
export type ShopCatalogFormValues = z.infer<typeof shopCatalogFormSchema>;
export type OrgSettingsDraftFormValues = z.infer<typeof orgSettingsDraftFormSchema>;
export type SoundRulesDraftFormValues = z.infer<typeof soundRulesDraftFormSchema>;
export type SoundRuleFormValues = z.infer<typeof soundRuleFormSchema>;
export type SoundClipNameFormValues = z.infer<typeof soundClipNameFormSchema>;
export type LedRulesDraftFormValues = z.infer<typeof ledRulesDraftFormSchema>;
export type LedRuleFormValues = z.infer<typeof ledRuleFormSchema>;

export type DiscordChannelsDraft =
  DiscordSettingsDraftFormValues["overrides"][string];
export type StoragePickListFormValues = z.infer<typeof storagePickListFormSchema>;
export type FeederTestFormValues = z.infer<typeof feederTestFormSchema>;
export type CustomShortLinkFormValues = z.infer<typeof customShortLinkFormSchema>;
export type CustomShortLinkUpdateValues = z.infer<typeof customShortLinkUpdateSchema>;
