import type { CardCondition } from "@magic-vault/shared";
import type { TcgplayerEditionSubTypes } from "./card-search";
import type { tcgplayerSkus } from "../../db/schema";

export type TcgplayerSkuRow = typeof tcgplayerSkus.$inferSelect;

export interface TcgplayerSkuTarget {
  productId: number;
  variants: string[];
  condition: CardCondition;
  languageCode: string;
  editions?: TcgplayerEditionSubTypes;
}
