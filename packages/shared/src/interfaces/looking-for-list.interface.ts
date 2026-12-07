import type { LOOKING_FOR_LIST_SAVE_ERROR_CODES } from "../constants/looking-for-list.constant";
import type { Result } from "./result.interface";
import type { TradeOfferCardOption } from "./trade-offers.interface";

export interface LookingForCardRef {
  gameKey: string;
  lang: string;
  cardId: string;
}

export type LookingForCard = TradeOfferCardOption;

export interface LookingForListSettings {
  cards: LookingForCard[];
  canEdit: boolean;
}

export interface LookingForListFormValues {
  cards: LookingForCard[];
}

export type LookingForListSaveErrorCode = (typeof LOOKING_FOR_LIST_SAVE_ERROR_CODES)[number];

export type LookingForListSaveResult = Result<LookingForListSettings> & {
  errorCode?: LookingForListSaveErrorCode;
};
