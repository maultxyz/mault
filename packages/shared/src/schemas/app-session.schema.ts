import { z } from "zod";

export const APP_SESSION_TOKEN_MAX_LENGTH = 1024;

export const appSessionSchema = z.object({
  sessionToken: z.string().min(1).max(APP_SESSION_TOKEN_MAX_LENGTH),
});
