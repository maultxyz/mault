import { z } from "zod";
import {
  LOOKING_FOR_CARD_ID_MAX_LENGTH,
  LOOKING_FOR_CARDS_MAX,
  LOOKING_FOR_GAME_KEY_MAX_LENGTH,
  LOOKING_FOR_LANGUAGE_MAX_LENGTH,
} from "../constants/looking-for-list.constant";
import { formValidationMessage } from "../form-validation";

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
