import type { CARD_LANGUAGES } from "../constants/card-language.constant";

export type CardLanguage = (typeof CARD_LANGUAGES)[number];

export interface CardLanguagePrintingAvailability {
  isAvailable: boolean;
}
