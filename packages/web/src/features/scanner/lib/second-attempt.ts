import type { ScanSecondAttemptHoldView } from "@/lib/interfaces/scanner";
import type { TFunction } from "i18next";

export function secondAttemptHoldText(
  t: TFunction<"scanner">,
  hold: ScanSecondAttemptHoldView,
): string {
  return hold.reason === "unidentified"
    ? t("secondAttempt.unidentified")
    : t("secondAttempt.ambiguous", { name: hold.cardName ?? "" });
}
