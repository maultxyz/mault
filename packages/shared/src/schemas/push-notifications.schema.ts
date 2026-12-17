import { z } from "zod";
import {
  PUSH_NOTIFICATION_KINDS,
  PUSH_NOTIFICATION_LOCALES,
  PUSH_NOTIFICATION_PLATFORMS,
  PUSH_NOTIFICATION_TOKEN_MAX_LENGTH,
} from "../constants/push-notifications.constant";

export const pushDeviceTokenSchema = z.object({
  token: z.string().trim().min(1).max(PUSH_NOTIFICATION_TOKEN_MAX_LENGTH),
});

export const pushDeviceRegistrationSchema = pushDeviceTokenSchema.extend({
  platform: z.enum(PUSH_NOTIFICATION_PLATFORMS),
  locale: z.enum(PUSH_NOTIFICATION_LOCALES),
  kinds: z.array(z.enum(PUSH_NOTIFICATION_KINDS)).max(PUSH_NOTIFICATION_KINDS.length),
});

export const pushNotificationDataSchema = z.object({
  kind: z.enum(PUSH_NOTIFICATION_KINDS),
  orgId: z.string().min(1).nullable(),
  path: z.string().startsWith("/"),
});

export const pushNotificationSettingsFormSchema = z.object({
  kinds: z.array(z.enum(PUSH_NOTIFICATION_KINDS)),
});
