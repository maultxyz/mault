import type { z } from "zod";
import type { signInSchema } from "@/features/account/lib/auth-schemas";
import type { deleteAccountConfirmationSchema } from "@/features/account/lib/delete-account-schema";
import type { deleteOrganizationConfirmationSchema } from "@/features/org/lib/delete-organization-schema";
import type { binSchema } from "@/features/rules/lib/bin-schema";
import type { gameBinsSchema } from "@/features/rules/lib/game-bins";
import type { modeSchema, repackSchema } from "@/features/rules/lib/mode-schema";

export type SignInValues = z.infer<typeof signInSchema>;

export type DeleteOrganizationConfirmationValues = z.infer<ReturnType<typeof deleteOrganizationConfirmationSchema>>;

export type DeleteAccountConfirmationValues = z.infer<ReturnType<typeof deleteAccountConfirmationSchema>>;

export type BinFormValues = z.infer<typeof binSchema>;

export type ModeFormValues = z.infer<typeof modeSchema>;


export type GameBinsFormValues = z.infer<typeof gameBinsSchema>;

export type RepackFormInput = z.input<typeof repackSchema>;

export type RepackFormValues = z.output<typeof repackSchema>;
