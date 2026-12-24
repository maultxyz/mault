import type { CardCostFormValues, SellPriceFormValues } from "../schemas/business-forms.schema";

export const SET_PRICES_TABS = ["sell", "cost", "reprice"] as const;

export const SELL_PRICE_FORM_DEFAULT_VALUES: SellPriceFormValues = { mode: "default", fixedPrice: 0 };

export const CARD_COST_FORM_DEFAULT_VALUES: CardCostFormValues = { mode: "each", amount: 0 };
