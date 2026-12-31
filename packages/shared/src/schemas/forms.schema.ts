import { z } from "zod";
import { API_KEY_NAME_MAX_LENGTH } from "../constants/api-keys.constant";
import { SYNC_API_KEY_PERMISSIONS } from "../constants/sync-api-keys.constant";
import { IMPERSONATION_PASSWORD_MAX_LENGTH } from "../constants/auth.constant";
import { CARD_CONDITIONS, CARDMARKET_CONDITIONS, CONDITION_SCALES } from "../constants/card-condition.constant";
import {
  FEEDER_TEST_MAX_CARD_COUNT,
  FEEDER_TEST_MIN_CARD_COUNT,
} from "../constants/feeder-test.constant";
import {
  EMAIL_VERIFICATION_CODE_LENGTH,
  ORGANIZATION_NAME_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  WEBHOOK_FORM_URL_PATTERN,
} from "../constants/form-validation.constant";
import { CARD_RESERVATION_HOLD_DAY_CHOICES } from "../constants/card-reservations.constant";
import { NOTIFICATION_RULE_NAME_MAX_LENGTH } from "../constants/integrations.constant";
import { ORG_PRICE_SOURCES } from "../constants/price-source.constant";
import {
  SHOP_CATALOG_NAME_MAX_LENGTH,
  SHOP_CATALOG_RESERVATION_POLICY_MAX_LENGTH,
  SHOP_CATALOG_SOURCES_MAX,
} from "../constants/shop-catalogs.constant";
import { SET_DESCRIPTION_MAX_LENGTH, SET_NAME_MAX_LENGTH } from "../constants/sort-bins.constant";
import { DEVICE_NAME_MAX_LENGTH } from "../constants/sorters.constant";
import { storagePickListEntries } from "../storage-pick-list";
import {
  EMPTY_BIN_NEW_LOCATION,
  STORAGE_LOCATION_BATCH_SIZE_MAX,
  STORAGE_LOCATION_CAPACITY_MAX,
  STORAGE_LOCATION_NAME_MAX_LENGTH,
  STORAGE_LOCATION_SERIES_COUNT_MAX,
  STORAGE_LOCATION_SERIES_START_MAX,
} from "../constants/sorters.constant";
import {
  SOUND_CLIP_NAME_MAX_LENGTH,
  SOUND_RULE_NAME_MAX_LENGTH,
} from "../constants/sounds.constant";
import {
  LED_RULE_COLOR_KEYS,
  LED_RULE_DURATION_MS_MAX,
  LED_RULE_DURATION_MS_MIN,
  LED_RULE_EFFECTS,
  LED_RULE_EVENTS,
  LED_RULE_NAME_MAX_LENGTH,
  LED_RULE_PIXEL_COUNT,
  LED_RULE_STEPS_MAX,
  LED_RULE_TOTAL_DURATION_MS_MAX,
  LED_RULE_TRIGGERS,
} from "../constants/led-rules.constant";
import {
  WEBHOOK_DESCRIPTION_MAX_LENGTH,
  WEBHOOK_EVENTS,
  WEBHOOK_URL_MAX_LENGTH,
} from "../constants/webhooks.constant";
import { isConditionMultiplier } from "../card-condition";
import { EMPLOYEE_TITLE_NAME_MAX_LENGTH } from "../constants/business.constant";
import { formValidationMessage } from "../form-validation";
import { businessPermissionsSchema } from "./business-forms.schema";
import { PI_HOST_NAME_MAX_LENGTH, PI_SETUP_WIFI_COUNTRY_PATTERN } from "../constants/pi-link.constant";
import { wifiPasswordSchema, wifiSsidSchema } from "../sorter-wifi";
import { isPiPairingCode, normalizePiPairingCode } from "../pi-link";
import type {
  CardCondition,
  ConditionMultipliers,
  CardmarketCondition,
  ConditionScale,
} from "../interfaces/card-condition.interface";
import type { PriceSource } from "../interfaces/price-source.interface";
import type { BinRuleGroup } from "../interfaces/sort-bins.interface";

function nameSchema(maxLength: number) {
  return z
    .string()
    .trim()
    .min(1, formValidationMessage("nameRequired"))
    .max(maxLength, formValidationMessage("nameTooLong", { max: maxLength }));
}

const emailSchema = z
  .string()
  .trim()
  .email(formValidationMessage("emailInvalid"));

export function nonEmptyRuleGroupSchema() {
  return z.custom<BinRuleGroup>(
    (value) =>
      !!value &&
      typeof value === "object" &&
      Array.isArray((value as BinRuleGroup).conditions) &&
      (value as BinRuleGroup).conditions.length > 0,
    formValidationMessage("conditionsRequired"),
  );
}

export const updateNameFormSchema = z.object({
  name: z.string().trim().min(1, formValidationMessage("nameRequired")),
});

export const changeEmailFormSchema = z.object({ newEmail: emailSchema });

export const signUpFormSchema = z.object({
  name: z.string().trim().min(1, formValidationMessage("nameRequired")),
  email: emailSchema,
  password: z
    .string()
    .min(
      PASSWORD_MIN_LENGTH,
      formValidationMessage("passwordTooShort", { min: PASSWORD_MIN_LENGTH }),
    ),
});

export const changePasswordFormSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, formValidationMessage("currentPasswordRequired")),
    newPassword: z
      .string()
      .min(
        PASSWORD_MIN_LENGTH,
        formValidationMessage("passwordTooShort", { min: PASSWORD_MIN_LENGTH }),
      ),
    confirmPassword: z.string(),
    revokeOtherSessions: z.boolean(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: formValidationMessage("passwordMismatch"),
    path: ["confirmPassword"],
  });

export const createCollectionFormSchema = z.object({
  name: nameSchema(SET_NAME_MAX_LENGTH),
  gameGuid: z.string().min(1, formValidationMessage("gameRequired")),
  lang: z.string().min(1, formValidationMessage("languageRequired")),
  matchAllLanguages: z.boolean(),
  matchLanguages: z.array(z.string()),
  isPrivate: z.boolean(),
});

export const newCollectionFormSchema = z.discriminatedUnion("sortsByGame", [
  createCollectionFormSchema.extend({ sortsByGame: z.literal(false) }),
  createCollectionFormSchema.pick({ name: true, isPrivate: true }).extend({
    sortsByGame: z.literal(true),
    gameGuid: z.string(),
    lang: z.string(),
    matchAllLanguages: z.boolean(),
    matchLanguages: z.array(z.string()),
  }),
]);

export const editCollectionFormSchema = createCollectionFormSchema.omit({
  gameGuid: true,
});

export const organizationNameFormSchema = z.object({
  name: nameSchema(ORGANIZATION_NAME_MAX_LENGTH),
});

export const organizationInviteFormSchema = z.object({
  email: emailSchema,
  role: z.enum(["admin", "member"]),
});

export const orgApiKeyFormSchema = z.object({
  name: nameSchema(API_KEY_NAME_MAX_LENGTH),
  allowWrite: z.boolean(),
});

export const piHostClaimFormSchema = z.object({
  code: z
    .string()
    .refine(isPiPairingCode, formValidationMessage("piPairingCodeInvalid"))
    .transform(normalizePiPairingCode),
  name: nameSchema(PI_HOST_NAME_MAX_LENGTH),
});

export const raspberryPiRunFormSchema = z.object({
  collectionGuid: z.string().min(1, formValidationMessage("collectionRequired")),
  condition: z.enum(CARD_CONDITIONS as [CardCondition, ...CardCondition[]]),
  cardmarketCondition: z.enum(CARDMARKET_CONDITIONS as [CardmarketCondition, ...CardmarketCondition[]]).nullish(),
  autoFeed: z.boolean(),
});

export const piHostNameFormSchema = z.object({
  name: nameSchema(PI_HOST_NAME_MAX_LENGTH),
});

export const employeeTitleFormSchema = z.object({
  name: nameSchema(EMPLOYEE_TITLE_NAME_MAX_LENGTH),
  permissions: businessPermissionsSchema,
  memberUserIds: z.array(z.string().min(1)),
});

export const piHostSetupFormSchema = z
  .object({
    name: nameSchema(PI_HOST_NAME_MAX_LENGTH),
    wifiName: wifiSsidSchema,
    wifiPassword: wifiPasswordSchema,
    wifiCountry: z
      .string()
      .transform((value) => value.trim().toUpperCase())
      .refine((value) => PI_SETUP_WIFI_COUNTRY_PATTERN.test(value), formValidationMessage("wifiCountryInvalid")),
  })
  .superRefine((values, context) => {
    if (!values.wifiName && values.wifiPassword)
      context.addIssue({ code: "custom", path: ["wifiName"], message: formValidationMessage("wifiSsidRequired") });
    if (values.wifiName && !values.wifiPassword)
      context.addIssue({
        code: "custom",
        path: ["wifiPassword"],
        message: formValidationMessage("wifiPasswordRequired"),
      });
  });

export const syncApiKeyFormSchema = z.object({
  name: nameSchema(API_KEY_NAME_MAX_LENGTH),
  permissions: z
    .array(z.enum(SYNC_API_KEY_PERMISSIONS))
    .min(1, formValidationMessage("permissionsRequired")),
});

const shopCatalogFieldsSchema = z.object({
  name: nameSchema(SHOP_CATALOG_NAME_MAX_LENGTH),
  showsPrices: z.boolean(),
  showsScans: z.boolean(),
  isPublic: z.boolean(),
  collectionGuids: z.array(z.string()).max(SHOP_CATALOG_SOURCES_MAX),
  storageLocationGuids: z.array(z.string()).max(SHOP_CATALOG_SOURCES_MAX),
});

const shopCatalogReservationHoldDaysSchema = z
  .number()
  .refine((days) => (CARD_RESERVATION_HOLD_DAY_CHOICES as readonly number[]).includes(days));

const shopCatalogReservationPolicySchema = z
  .string()
  .trim()
  .max(
    SHOP_CATALOG_RESERVATION_POLICY_MAX_LENGTH,
    formValidationMessage("nameTooLong", { max: SHOP_CATALOG_RESERVATION_POLICY_MAX_LENGTH }),
  );

function hasShopCatalogSource(
  values: Pick<z.infer<typeof shopCatalogFieldsSchema>, "collectionGuids" | "storageLocationGuids">,
): boolean {
  return values.collectionGuids.length + values.storageLocationGuids.length > 0;
}

const SHOP_CATALOG_SOURCES_REQUIRED = {
  message: formValidationMessage("catalogSourcesRequired"),
  path: ["collectionGuids"],
};

export const shopCatalogFormSchema = shopCatalogFieldsSchema
  .extend({
    allowsReservations: z.boolean(),
    reservationsRequireAccount: z.boolean(),
    acceptsTradeOffers: z.boolean(),
    isKiosk: z.boolean(),
    reservationHoldDays: shopCatalogReservationHoldDaysSchema,
    reservationPolicy: shopCatalogReservationPolicySchema,
    shortDomain: z.string().nullable(),
  })
  .refine(hasShopCatalogSource, SHOP_CATALOG_SOURCES_REQUIRED);

export const shopCatalogRequestSchema = shopCatalogFieldsSchema
  .extend({
    showsScans: z.boolean().optional(),
    allowsReservations: z.boolean().optional(),
    reservationsRequireAccount: z.boolean().optional(),
    acceptsTradeOffers: z.boolean().optional(),
    isKiosk: z.boolean().optional(),
    reservationHoldDays: shopCatalogReservationHoldDaysSchema.optional(),
    reservationPolicy: shopCatalogReservationPolicySchema.optional(),
    shortDomain: z.string().nullable().optional(),
  })
  .refine(hasShopCatalogSource, SHOP_CATALOG_SOURCES_REQUIRED);

function boundedWholeNumberSchema(min: number, max: number) {
  return z
    .number(formValidationMessage("wholeNumber"))
    .int(formValidationMessage("wholeNumber"))
    .min(min, formValidationMessage("atLeast", { min }))
    .max(max, formValidationMessage("atMost", { max }));
}

const storageLocationCapacitySchema = boundedWholeNumberSchema(
  1,
  STORAGE_LOCATION_CAPACITY_MAX,
).nullable();

const storageLocationBatchSizeSchema = boundedWholeNumberSchema(
  1,
  STORAGE_LOCATION_BATCH_SIZE_MAX,
).nullable();

export const storageLocationNameFormSchema = z.object({
  name: nameSchema(STORAGE_LOCATION_NAME_MAX_LENGTH),
  capacity: storageLocationCapacitySchema,
  batchSize: storageLocationBatchSizeSchema,
  isPrivate: z.boolean(),
});

export const binLocationChoiceSchema = z.object({
  locationGuid: z.string().min(1, formValidationMessage("storageLocationRequired")),
  newName: z
    .string()
    .trim()
    .max(
      STORAGE_LOCATION_NAME_MAX_LENGTH,
      formValidationMessage("nameTooLong", { max: STORAGE_LOCATION_NAME_MAX_LENGTH }),
    ),
});

export const emptyBinLocationSchema = binLocationChoiceSchema.superRefine((values, ctx) => {
  if (values.locationGuid === EMPTY_BIN_NEW_LOCATION && !values.newName) {
    ctx.addIssue({ code: "custom", message: formValidationMessage("nameRequired"), path: ["newName"] });
  }
});

export const storageLocationBulkSizesFormSchema = z
  .object({
    changesCapacity: z.boolean(),
    capacity: storageLocationCapacitySchema,
    changesBatchSize: z.boolean(),
    batchSize: storageLocationBatchSizeSchema,
  })
  .refine((values) => values.changesCapacity || values.changesBatchSize, {
    message: formValidationMessage("valueRequired"),
    path: ["changesCapacity"],
  });

export const storageLocationSeriesFormSchema = z
  .object({
    prefix: z
      .string()
      .trim()
      .min(1, formValidationMessage("nameRequired"))
      .max(
        STORAGE_LOCATION_NAME_MAX_LENGTH - String(STORAGE_LOCATION_SERIES_START_MAX).length,
        formValidationMessage("nameTooLong", {
          max: STORAGE_LOCATION_NAME_MAX_LENGTH - String(STORAGE_LOCATION_SERIES_START_MAX).length,
        }),
      ),
    firstNumber: boundedWholeNumberSchema(0, STORAGE_LOCATION_SERIES_START_MAX),
    count: boundedWholeNumberSchema(1, STORAGE_LOCATION_SERIES_COUNT_MAX),
    capacity: storageLocationCapacitySchema,
    batchSize: storageLocationBatchSizeSchema,
  });

export const scanDraftFormSchema = z.object({
  foilType: z.string().nullable(),
  stamp: z.string().nullable(),
  condition: z.enum(CARD_CONDITIONS as [CardCondition, ...CardCondition[]]),
  cardmarketCondition: z.enum(CARDMARKET_CONDITIONS as [CardmarketCondition, ...CardmarketCondition[]]).nullable(),
  language: z.string().min(1),
  acquisitionCost: z
    .number()
    .min(0, formValidationMessage("atLeast", { min: 0 }))
    .nullable(),
});

const discordChannelIdSchema = z.string().nullable();

export const discordSettingsDraftFormSchema = z.object({
  scanChannelId: discordChannelIdSchema,
  errorChannelId: discordChannelIdSchema,
  scanRoleId: discordChannelIdSchema,
  errorRoleId: discordChannelIdSchema,
  tradeChannelId: discordChannelIdSchema,
  tradeRoleId: discordChannelIdSchema,
  overrides: z.record(
    z.string(),
    z.object({
      scanChannelId: discordChannelIdSchema,
      errorChannelId: discordChannelIdSchema,
    }),
  ),
  ruleEnabled: z.record(z.string(), z.boolean()),
  discordNotifyOnScan: z.boolean(),
  discordScanUseThreads: z.boolean(),
});

export const notificationRuleFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, formValidationMessage("ruleNameRequired"))
    .max(
      NOTIFICATION_RULE_NAME_MAX_LENGTH,
      formValidationMessage("nameTooLong", {
        max: NOTIFICATION_RULE_NAME_MAX_LENGTH,
      }),
    ),
  channelId: z.string().min(1, formValidationMessage("channelRequired")),
  roleId: z.string().nullable(),
  isEnabled: z.boolean(),
  rules: nonEmptyRuleGroupSchema(),
});

export const webhookFormSchema = z.object({
  url: z
    .string()
    .trim()
    .max(WEBHOOK_URL_MAX_LENGTH, formValidationMessage("webhookUrlInvalid"))
    .regex(WEBHOOK_FORM_URL_PATTERN, formValidationMessage("webhookUrlInvalid")),
  description: z
    .string()
    .trim()
    .max(
      WEBHOOK_DESCRIPTION_MAX_LENGTH,
      formValidationMessage("nameTooLong", {
        max: WEBHOOK_DESCRIPTION_MAX_LENGTH,
      }),
    ),
  events: z
    .array(z.enum(WEBHOOK_EVENTS))
    .min(1, formValidationMessage("eventsRequired")),
});

export const priceSourceSchema = z.custom<PriceSource>((value) =>
  ORG_PRICE_SOURCES.includes(value as PriceSource),
);

export const conditionMultipliersSchema = z.custom<ConditionMultipliers>(
  (value) =>
    !!value &&
    typeof value === "object" &&
    CARD_CONDITIONS.every((condition) =>
      isConditionMultiplier((value as Record<string, unknown>)[condition]),
    ),
  formValidationMessage("conditionMultipliersInvalid"),
);

export const orgSettingsDraftFormSchema = z.object({
  primaryColor: z.string().nullable(),
  scannerLayout: z.enum(["horizontal", "vertical"]),
  priceSource: priceSourceSchema,
  sessionWrappedEnabled: z.boolean(),
  ocrEnabled: z.boolean(),
  highAccuracyScans: z.boolean(),
  foilLightingCheckEnabled: z.boolean(),
  foilStarDetectionEnabled: z.boolean(),
  scanLedsEnabled: z.boolean(),
  saveFullResolutionScanPhotos: z.boolean(),
  watermarkScanImageDownloads: z.boolean(),
  correctionBinPrompt: z.boolean(),
  confirmCardCorrections: z.boolean(),
  pauseScanningOnDeploy: z.boolean(),
  pauseOnUnidentifiedScans: z.boolean(),
  pauseOnAmbiguousScans: z.boolean(),
  leaderboardOptIn: z.boolean(),
  correctionAutoCloseSeconds: z.number().int().positive().nullable(),
  conditionMultipliers: conditionMultipliersSchema,
  conditionScale: z.enum(CONDITION_SCALES as [ConditionScale, ...ConditionScale[]]),
});

export const soundRulesDraftFormSchema = z.object({
  order: z.array(z.string()),
  enabled: z.record(z.string(), z.boolean()),
});

export const soundRuleFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, formValidationMessage("ruleNameRequired"))
    .max(
      SOUND_RULE_NAME_MAX_LENGTH,
      formValidationMessage("nameTooLong", { max: SOUND_RULE_NAME_MAX_LENGTH }),
    ),
  clipGuid: z.string().min(1, formValidationMessage("clipRequired")),
  isEnabled: z.boolean(),
  rules: nonEmptyRuleGroupSchema(),
});

export const ledRulesDraftFormSchema = soundRulesDraftFormSchema;

export const ledRuleStepFormSchema = z.object({
  leds: z
    .array(z.number().int().min(0).max(LED_RULE_PIXEL_COUNT - 1))
    .min(1, formValidationMessage("ledsRequired")),
  color: z.enum(LED_RULE_COLOR_KEYS),
  effect: z.enum(LED_RULE_EFFECTS),
  durationMs: z
    .number()
    .int()
    .min(LED_RULE_DURATION_MS_MIN)
    .max(LED_RULE_DURATION_MS_MAX),
});

export const ledRuleFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, formValidationMessage("ruleNameRequired"))
      .max(
        LED_RULE_NAME_MAX_LENGTH,
        formValidationMessage("nameTooLong", { max: LED_RULE_NAME_MAX_LENGTH }),
      ),
    isEnabled: z.boolean(),
    trigger: z.enum(LED_RULE_TRIGGERS),
    event: z.enum(LED_RULE_EVENTS).nullable(),
    rules: z.custom<BinRuleGroup>(),
    soundClipGuid: z.string().nullable(),
    steps: z.array(ledRuleStepFormSchema).max(LED_RULE_STEPS_MAX),
  })
  .superRefine((value, context) => {
    const totalMs = value.steps.reduce((total, step) => total + step.durationMs, 0);
    if (totalMs > LED_RULE_TOTAL_DURATION_MS_MAX) {
      context.addIssue({
        code: "custom",
        path: ["steps"],
        message: formValidationMessage("ledStepsTooLong", {
          max: LED_RULE_TOTAL_DURATION_MS_MAX / 1000,
        }),
      });
    }
    if (value.steps.length === 0 && !value.soundClipGuid) {
      context.addIssue({
        code: "custom",
        path: ["steps"],
        message: formValidationMessage("ruleOutputRequired"),
      });
    }
    if (value.trigger === "event" && !value.event) {
      context.addIssue({
        code: "custom",
        path: ["event"],
        message: formValidationMessage("eventRequired"),
      });
    }
    if (
      value.trigger === "card" &&
      !nonEmptyRuleGroupSchema().safeParse(value.rules).success
    ) {
      context.addIssue({
        code: "custom",
        path: ["rules"],
        message: formValidationMessage("conditionsRequired"),
      });
    }
  });

export const soundClipNameFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, formValidationMessage("clipNameRequired"))
    .max(
      SOUND_CLIP_NAME_MAX_LENGTH,
      formValidationMessage("nameTooLong", { max: SOUND_CLIP_NAME_MAX_LENGTH }),
    ),
});

export const storagePickListFormSchema = z.object({
  decklist: z
    .string()
    .refine((decklist) => storagePickListEntries(decklist).length > 0, formValidationMessage("decklistRequired")),
});

export const feederTestFormSchema = z.object({
  runUntilStopped: z.boolean(),
  cardsToSend: z
    .number(formValidationMessage("wholeNumber"))
    .int(formValidationMessage("wholeNumber"))
    .min(FEEDER_TEST_MIN_CARD_COUNT, formValidationMessage("atLeast", { min: FEEDER_TEST_MIN_CARD_COUNT }))
    .max(FEEDER_TEST_MAX_CARD_COUNT, formValidationMessage("atMost", { max: FEEDER_TEST_MAX_CARD_COUNT })),
});

export const presetDescriptionFormSchema = z.object({
  description: z
    .string()
    .trim()
    .max(
      SET_DESCRIPTION_MAX_LENGTH,
      formValidationMessage("textTooLong", { max: SET_DESCRIPTION_MAX_LENGTH }),
    ),
});

export type PresetDescriptionFormValues = z.infer<typeof presetDescriptionFormSchema>;

export const deviceNameFormSchema = z.object({
  name: nameSchema(DEVICE_NAME_MAX_LENGTH),
});

export type DeviceNameFormValues = z.infer<typeof deviceNameFormSchema>;

export const sorterSetupFormSchema = deviceNameFormSchema.extend({
  autoConnect: z.boolean(),
});

export type SorterSetupFormValues = z.infer<typeof sorterSetupFormSchema>;

export const presetDetailsFormSchema = presetDescriptionFormSchema.extend({
  name: nameSchema(SET_NAME_MAX_LENGTH),
});

export type PresetDetailsFormValues = z.infer<typeof presetDetailsFormSchema>;
export type PiHostClaimFormInput = z.input<typeof piHostClaimFormSchema>;
export type PiHostClaimFormValues = z.output<typeof piHostClaimFormSchema>;
export type EmployeeTitleFormValues = z.infer<typeof employeeTitleFormSchema>;
export type PiHostNameFormValues = z.infer<typeof piHostNameFormSchema>;
export type RaspberryPiRunFormValues = z.infer<typeof raspberryPiRunFormSchema>;
export type PiHostSetupFormInput = z.input<typeof piHostSetupFormSchema>;
export type PiHostSetupFormValues = z.output<typeof piHostSetupFormSchema>;

export const deleteAccountPasswordSchema = (requiresPassword: boolean) =>
  z.object({
    password: requiresPassword
      ? z.string().min(1, formValidationMessage("currentPasswordRequired"))
      : z.string(),
  });

export const impersonationStartRequestSchema = z.object({
  allowsEdits: z.boolean().default(false),
  password: z.string().max(IMPERSONATION_PASSWORD_MAX_LENGTH).optional(),
});

export const sandboxOrganizationRequestSchema = z.object({
  password: z
    .string()
    .min(1, formValidationMessage("currentPasswordRequired"))
    .max(IMPERSONATION_PASSWORD_MAX_LENGTH),
});

export type SandboxOrganizationFormValues = z.infer<typeof sandboxOrganizationRequestSchema>;

export const personalApiKeyFormSchema = z.object({
  name: z.string().trim().min(1, formValidationMessage("nameRequired")),
});

export const verifyEmailFormSchema = z.object({
  otp: z
    .string()
    .trim()
    .length(
      EMAIL_VERIFICATION_CODE_LENGTH,
      formValidationMessage("verificationCodeLength", { length: EMAIL_VERIFICATION_CODE_LENGTH }),
    )
    .regex(/^\d+$/, formValidationMessage("verificationCodeNumeric")),
});
