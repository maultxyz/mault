import { deleteAccountPasswordSchema } from "@magic-vault/shared";
import { z } from "zod";

export const deleteAccountConfirmationSchema = (email: string, requiresPassword: boolean) =>
  deleteAccountPasswordSchema(requiresPassword).extend({
    confirmationEmail: z
      .string()
      .refine((typedEmail) => email.trim().length > 0 && typedEmail.trim().toLowerCase() === email.trim().toLowerCase()),
  });
