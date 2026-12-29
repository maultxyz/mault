import { formValidationMessage } from "@magic-vault/shared";
import { z } from "zod";

export const impersonationStartFormSchema = z
  .object({
    access: z.enum(["view", "edit"]),
    password: z.string(),
  })
  .refine((values) => values.access === "view" || values.password.length > 0, {
    path: ["password"],
    message: formValidationMessage("currentPasswordRequired"),
  });

export type ImpersonationStartFormValues = z.infer<typeof impersonationStartFormSchema>;
