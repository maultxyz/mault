import { z } from "zod";
import {
  DEFAULT_LOOKING_FOR_CARD_SORT,
  LOOKING_FOR_CARD_ID_MAX_LENGTH,
  LOOKING_FOR_CARD_SORTS,
  LOOKING_FOR_CARDS_MAX,
  LOOKING_FOR_CARDS_PER_REQUEST_MAX,
  LOOKING_FOR_GAME_KEY_MAX_LENGTH,
  LOOKING_FOR_LANGUAGE_MAX_LENGTH,
  LOOKING_FOR_MOST_WANTED_MAX,
  LOOKING_FOR_PAGE_SIZE,
  LOOKING_FOR_PAGE_SIZE_MAX,
  LOOKING_FOR_SEARCH_MAX_LENGTH,
} from "../constants/looking-for-list.constant";
import { COLLECTION_CSV_IMPORT_MAX_ROWS } from "../constants/collection-csv-import.constant";
import { formValidationMessage } from "../form-validation";
import { collectionCsvImportRowSchema } from "./collection-csv-import.schema";

const lookingForCardRefSchema = z.object({
  gameKey: z.string().min(1).max(LOOKING_FOR_GAME_KEY_MAX_LENGTH),
  lang: z.string().min(1).max(LOOKING_FOR_LANGUAGE_MAX_LENGTH),
  cardId: z.string().min(1).max(LOOKING_FOR_CARD_ID_MAX_LENGTH),
});

const tooManyLookingForCardsMessage = formValidationMessage("lookingForTooManyCards", {
  max: LOOKING_FOR_CARDS_MAX,
});

export const lookingForListSaveSchema = z.object({
  cards: z.array(lookingForCardRefSchema).max(LOOKING_FOR_CARDS_MAX, tooManyLookingForCardsMessage),
});

export const lookingForCardsSchema = z.object({
  cards: z.array(lookingForCardRefSchema).min(1).max(LOOKING_FOR_CARDS_PER_REQUEST_MAX),
});

export const lookingForCardAdditionsSchema = z.object({
  cards: z
    .array(
      lookingForCardRefSchema.extend({
        position: z.int32().optional(),
        addedAt: z.iso.datetime().optional(),
        mostWantedRank: z.number().int().min(1).max(LOOKING_FOR_MOST_WANTED_MAX).optional(),
      }),
    )
    .min(1)
    .max(LOOKING_FOR_CARDS_PER_REQUEST_MAX),
});

export const lookingForCsvImportSchema = z.object({
  gameKey: z.string().min(1).max(LOOKING_FOR_GAME_KEY_MAX_LENGTH),
  lang: z.string().min(1).max(LOOKING_FOR_LANGUAGE_MAX_LENGTH),
  rows: z.array(collectionCsvImportRowSchema).min(1).max(COLLECTION_CSV_IMPORT_MAX_ROWS),
});

export const lookingForMostWantedSchema = z.object({
  cards: z.array(lookingForCardRefSchema).max(LOOKING_FOR_MOST_WANTED_MAX),
});

export const lookingForCardsRequestSchema = z.object({
  search: z.string().trim().max(LOOKING_FOR_SEARCH_MAX_LENGTH).catch(""),
  gameKey: z.string().min(1).max(LOOKING_FOR_GAME_KEY_MAX_LENGTH).nullable().catch(null),
  sort: z.enum(LOOKING_FOR_CARD_SORTS).catch(DEFAULT_LOOKING_FOR_CARD_SORT),
  page: z.coerce.number().int().min(1).max(1_000_000).catch(1),
  pageSize: z.coerce.number().int().min(1).max(LOOKING_FOR_PAGE_SIZE_MAX).catch(LOOKING_FOR_PAGE_SIZE),
});

export const lookingForListFormSchema = z.object({
  cards: z
    .array(
      lookingForCardRefSchema.extend({
        name: z.string(),
        setCode: z.string(),
        setName: z.string(),
        collectorNumber: z.string(),
        imageUrl: z.string().nullable(),
      }),
    )
    .max(LOOKING_FOR_CARDS_MAX, tooManyLookingForCardsMessage),
});
