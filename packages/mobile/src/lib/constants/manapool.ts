import type { ManapoolUploadSummary } from "@magic-vault/shared";
import type { ToastOptions } from "@/lib/interfaces/ui";

export const MANAPOOL_UPLOAD_TOAST_TONES: Record<ManapoolUploadSummary["tone"], NonNullable<ToastOptions["tone"]>> = {
  success: "success",
  neutral: "default",
  error: "destructive",
};
