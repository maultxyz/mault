import { z } from "zod";

export const deleteAccountConfirmationSchema = (email: string) =>
  z.object({
    confirmationEmail: z
      .string()
      .refine((typedEmail) => email.trim().length > 0 && typedEmail.trim().toLowerCase() === email.trim().toLowerCase()),
  });
