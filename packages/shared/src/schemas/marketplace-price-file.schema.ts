import { z } from "zod";
import {
  LISTED_CARDS_SEARCH_MAX_LENGTH,
  LISTED_CARD_SORTS,
  MARKETPLACE_KEYS,
  MARKETPLACE_MAX_PRICE,
  MARKETPLACE_PRICE_FILE_MAX_COPIES,
} from "../constants/marketplaces.constant";

export const marketplacePriceFileRequestSchema = z.object({
  marketplace: z.enum(MARKETPLACE_KEYS),
});

export const marketplacePriceFileSentSchema = z.object({
  marketplace: z.enum(MARKETPLACE_KEYS),
  sentPrices: z
    .array(
      z.object({
        scanIds: z.array(z.uuid()).min(1),
        price: z.number().positive().max(MARKETPLACE_MAX_PRICE),
      }),
    )
    .min(1)
    .refine(
      (groups) => groups.reduce((total, group) => total + group.scanIds.length, 0) <= MARKETPLACE_PRICE_FILE_MAX_COPIES,
    ),
});

export const listedCardsQuerySchema = z.object({
  search: z.string().trim().max(LISTED_CARDS_SEARCH_MAX_LENGTH).catch(""),
  marketplace: z.enum(MARKETPLACE_KEYS).nullable().catch(null),
  collectionGuid: z.uuid().nullable().catch(null),
  sort: z.enum(LISTED_CARD_SORTS).catch("newest"),
  page: z.coerce.number().int().min(1).catch(1),
});
