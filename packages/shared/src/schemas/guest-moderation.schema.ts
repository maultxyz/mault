import { z } from "zod";
import { GUEST_REPORT_DETAILS_MAX_LENGTH, GUEST_REPORT_REASONS } from "../constants/guest-moderation.constant";
import { formValidationMessage } from "../form-validation";

export const guestReportFormSchema = z.object({
  reason: z.enum(GUEST_REPORT_REASONS),
  details: z
    .string()
    .trim()
    .max(
      GUEST_REPORT_DETAILS_MAX_LENGTH,
      formValidationMessage("textTooLong", { max: GUEST_REPORT_DETAILS_MAX_LENGTH }),
    ),
});
