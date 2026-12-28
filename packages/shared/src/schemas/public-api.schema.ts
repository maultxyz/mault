import { z } from "zod";
import { CARD_CONDITIONS, CARDMARKET_CONDITIONS } from "../constants/card-condition.constant";
import type { CardCondition, CardmarketCondition } from "../interfaces/card-condition.interface";
import {
  API_FINISHES,
  PUBLIC_API_CARD_ID_FILTER_MAX,
  PUBLIC_API_TCGPLAYER_LISTED_MAX,
  PUBLIC_API_TCGPLAYER_PRICES_SENT_CARD_IDS_MAX,
  PUBLIC_API_TCGPLAYER_PRICES_SENT_MAX,
  PUBLIC_API_TCGPLAYER_SENT_PRICE_MAX,
  PUBLIC_API_PAGE_SIZE_MAX,
} from "../constants/api-keys.constant";
import { SET_NAME_MAX_LENGTH } from "../constants/sort-bins.constant";
import { DEVICE_ALERT_TYPES } from "../constants/business.constant";
import { TCGPLAYER_RECENTLY_LISTED_WINDOW_HOURS } from "../constants/tcgplayer-listings.constant";
import {
  MARKETPLACE_KEYS,
  MARKETPLACE_STOCK_REMOVAL_IDS_MAX,
  MARKETPLACE_STOCK_REMOVAL_REASONS,
} from "../constants/marketplaces.constant";

const timestamp = z.iso.datetime().describe("UTC ISO 8601 timestamp.");
const price = z
  .string()
  .nullable()
  .describe("Price as a decimal string, or null when there's no price.");

export const apiErrorSchema = z
  .object({
    object: z.literal("error"),
    code: z.enum([
      "bad_request",
      "unauthorized",
      "forbidden",
      "not_found",
      "conflict",
      "rate_limited",
      "internal_error",
    ]),
    status: z.number().int().describe("The HTTP status code."),
    details: z.string().describe("A human-readable explanation."),
  })
  .meta({ id: "Error", description: "Returned with every non-2xx status." });

export const apiCollectionRefSchema = z
  .object({
    object: z.literal("collection"),
    id: z.guid(),
    name: z.string(),
  })
  .meta({ id: "CollectionRef" });

export const apiCollectionSchema = z
  .object({
    object: z.literal("collection"),
    id: z.guid(),
    name: z.string(),
    game: z.string().nullable().describe("Game key, e.g. mtg."),
    lang: z.string(),
    card_count: z.number().int(),
  })
  .meta({ id: "Collection" });

export const apiCreateCollectionBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(SET_NAME_MAX_LENGTH)
      .describe("Has to be unique in the organization. Upper and lower case count as the same."),
    game: z.string().min(1).describe("Game key, e.g. mtg."),
    lang: z
      .string()
      .min(1)
      .describe("Language code of the cards, e.g. en. The game needs synced cards in it."),
    match_all_languages: z
      .boolean()
      .optional()
      .describe("Match cards in every language. Defaults to false."),
    match_languages: z
      .array(z.string())
      .optional()
      .describe(
        "Only look for these languages, e.g. en and fr. Needs match_all_languages to be true. Leave it out or empty for every language.",
      ),
  })
  .meta({ id: "CreateCollectionRequest" });

export const apiLocationRefSchema = z
  .object({
    object: z.literal("location"),
    id: z.guid(),
    name: z.string(),
  })
  .meta({ id: "LocationRef" });

export const apiCardLocationSchema = z
  .object({
    object: z.literal("location"),
    id: z.guid(),
    name: z.string(),
    position: z
      .number()
      .int()
      .describe(
        "Place in the box, counting up in the order cards were put away. Never renumbered, so there can be gaps.",
      ),
  })
  .meta({ id: "CardLocation" });

export const apiLocationSchema = z
  .object({
    object: z.literal("location"),
    id: z.guid(),
    name: z.string(),
    card_count: z.number().int(),
    created_at: timestamp,
  })
  .meta({ id: "Location" });

export const apiPricesSchema = z
  .object({
    usd: price.describe("TCGplayer market price."),
    usd_foil: price.describe("TCGplayer foil market price."),
    eur: price.describe("Cardmarket price trend."),
    eur_foil: price.describe("Cardmarket foil price trend."),
  })
  .meta({ id: "Prices" });

const purchaseUri = z
  .url()
  .nullable()
  .describe("A link to buy this printing, or null when the store doesn't carry the game.");

export const apiPurchaseUrisSchema = z
  .object({
    tcgplayer: purchaseUri.describe(
      "The TCGplayer product page, or a TCGplayer search when the product id isn't known.",
    ),
    cardmarket: purchaseUri.describe("A Cardmarket search for this card."),
    cardkingdom: purchaseUri.describe(
      "The Card Kingdom product page for this copy's finish, or a Card Kingdom search when the product isn't known.",
    ),
  })
  .meta({ id: "PurchaseUris" });

export const apiScannedCardSchema = z
  .object({
    object: z.literal("scanned_card"),
    id: z.guid().describe("This physical copy (the scan)."),
    card_id: z
      .string()
      .describe(
        "The printing. The Scryfall id for Magic, the source database's id for other games.",
      ),
    name: z.string(),
    set: z.string(),
    set_name: z.string(),
    collector_number: z.string(),
    rarity: z.string(),
    tcgplayer_product_id: z
      .number()
      .int()
      .nullable()
      .describe(
        "The printing's TCGplayer product id, or null when its card database doesn't list one.",
      ),
    cardmarket_product_id: z
      .number()
      .int()
      .nullable()
      .describe(
        "The printing's Cardmarket product id, or null when its card database doesn't list one.",
      ),
    cardkingdom_product_id: z
      .number()
      .int()
      .nullable()
      .describe(
        "The Card Kingdom product id for this copy's finish (falling back to the other finish), or null when Card Kingdom doesn't list the printing.",
      ),
    lang: z.string(),
    game: z.string().nullable().describe("Game key, e.g. mtg."),
    finish: z.enum(API_FINISHES),
    foil_type: z
      .string()
      .nullable()
      .describe("The game's foil type for foils, when recorded."),
    stamp: z
      .string()
      .nullable()
      .describe(
        "The printed stamp on this copy, such as 1st Edition, when recorded.",
      ),
    condition: z
      .enum(CARD_CONDITIONS as [CardCondition, ...CardCondition[]])
      .describe(
        "The copy's condition: NM, LP, MP, HP or DMG. NM until someone sets it. The prices block is always the NM market price.",
      ),
    cardmarket_condition: z
      .enum(CARDMARKET_CONDITIONS as [CardmarketCondition, ...CardmarketCondition[]])
      .optional()
      .describe(
        "The Cardmarket grade (MT, NM, EX, GD, LP, PL or PO) when one was recorded. Cardmarket LP is condition MP.",
      ),
    prices: apiPricesSchema,
    purchase_uris: apiPurchaseUrisSchema,
    location: apiCardLocationSchema
      .nullable()
      .describe("Where this copy is stored, or null."),
    collection: apiCollectionRefSchema,
    needs_review: z
      .boolean()
      .describe("True when the scan wasn't certain and nobody confirmed it."),
    is_reviewed: z
      .boolean()
      .describe(
        "True once someone has checked this copy in the app: accepted it during a review, confirmed the match or corrected it.",
      ),
    scanned_at: timestamp,
    created_at: timestamp,
    updated_at: timestamp,
  })
  .meta({
    id: "ScannedCard",
    description: "One physical copy of a card.",
  });

function listSchema<T extends z.ZodType>(item: T) {
  return z.object({
    object: z.literal("list"),
    has_more: z.boolean().describe("True when another page follows."),
    next_page: z
      .url()
      .nullable()
      .describe("The full URL of the next page, or null."),
    data: z.array(item),
  });
}

export const apiCollectionListSchema = listSchema(apiCollectionSchema).meta({
  id: "CollectionList",
});

export const apiLocationListSchema = listSchema(apiLocationSchema).meta({
  id: "LocationList",
});

export const apiScannedCardPageSchema = listSchema(apiScannedCardSchema).meta({
  id: "ScannedCardPage",
});

export const apiScannedCardListSchema = listSchema(apiScannedCardSchema)
  .extend({
    next_since: timestamp.describe(
      "Pass as since on your next sync. Set a minute before the request, so a card may repeat but none is missed.",
    ),
  })
  .meta({ id: "ScannedCardList" });

export const apiStoredCardsSchema = z
  .object({
    object: z.literal("stored_cards"),
    location: apiLocationRefSchema,
    cards: z.array(apiScannedCardSchema).describe("In position order."),
  })
  .meta({ id: "StoredCards" });

export const apiWebhookTestSchema = z
  .object({
    object: z.literal("test"),
    message: z.string(),
  })
  .meta({ id: "WebhookTest" });

export const apiSorterAlertSchema = z
  .object({
    object: z.literal("sorter_alert"),
    type: z
      .enum(DEVICE_ALERT_TYPES)
      .describe(
        "jam, error, timeout, restart, feeder_empty, offline (lost its connection without disconnecting) or maintenance (service interval reached).",
      ),
    title: z.string(),
    description: z.string(),
    sorter: z
      .object({
        object: z.literal("sorter"),
        id: z.guid(),
        name: z.string(),
      })
      .nullable()
      .describe("Null when the app couldn't tell which sorter it was."),
  })
  .meta({ id: "SorterAlert" });

function eventSchema<T extends z.ZodType>(type: string, data: T) {
  return z.object({
    object: z.literal("event"),
    id: z.guid().describe("Also sent as X-Mault-Delivery. Retries reuse it."),
    type: z.literal(type),
    created_at: timestamp,
    data,
  });
}

export const apiCardScannedEventSchema = eventSchema(
  "card.scanned",
  apiScannedCardSchema,
).meta({ id: "CardScannedEvent" });

export const apiCardsStoredEventSchema = eventSchema(
  "cards.stored",
  apiStoredCardsSchema,
).meta({ id: "CardsStoredEvent" });

export const apiSorterAlertEventSchema = eventSchema(
  "sorter.alert",
  apiSorterAlertSchema,
).meta({ id: "SorterAlertEvent" });

export const apiWebhookTestEventSchema = eventSchema(
  "webhook.test",
  apiWebhookTestSchema,
).meta({ id: "WebhookTestEvent" });

export const apiIdParamsSchema = z.object({
  id: z.guid().describe("The object's id."),
});

const limitParam = z
  .string()
  .regex(/^\d+$/)
  .refine((value) => {
    const limit = Number(value);
    return limit >= 1 && limit <= PUBLIC_API_PAGE_SIZE_MAX;
  }, `Must be from 1 to ${PUBLIC_API_PAGE_SIZE_MAX}.`)
  .optional()
  .describe(`Page size, 1 to ${PUBLIC_API_PAGE_SIZE_MAX}. Defaults to 100.`);

const cursorParam = z
  .string()
  .optional()
  .describe("Taken from next_page. You don't build it yourself.");

export const apiLocationCardsQuerySchema = z.object({
  limit: limitParam,
  cursor: cursorParam,
});

export const apiListCardsQuerySchema = z.object({
  card_id: z
    .string()
    .refine(
      (value) =>
        value.split(",").filter(Boolean).length <=
        PUBLIC_API_CARD_ID_FILTER_MAX,
      `At most ${PUBLIC_API_CARD_ID_FILTER_MAX} ids.`,
    )
    .optional()
    .describe(
      `Only these printings. One id, or up to ${PUBLIC_API_CARD_ID_FILTER_MAX} separated by commas.`,
    ),
  name: z
    .string()
    .optional()
    .describe("Name contains this text (case-insensitive)."),
  set: z.string().optional().describe("Set code, e.g. m10."),
  collector_number: z
    .string()
    .optional()
    .describe("Collector number. Leading zeros are ignored."),
  finish: z.enum(API_FINISHES).optional().describe("foil or nonfoil."),
  in_storage: z
    .enum(["true", "false"])
    .optional()
    .describe("true for cards in a storage location, false for the rest."),
  collection: z.guid().optional().describe("Only cards in this collection."),
  since: z.iso
    .datetime({ offset: true })
    .optional()
    .describe(
      "Only cards that changed after this timestamp, ordered by updated_at. Use next_since from your previous sync.",
    ),
  limit: limitParam,
  cursor: cursorParam,
});

export const apiMoveCardBodySchema = z
  .object({
    location: z
      .guid()
      .describe(
        "The storage location to move the card into. It's added at the end of that box.",
      ),
  })
  .meta({ id: "MoveCardRequest" });

export const apiTcgplayerListingSchema = z
  .object({
    object: z.literal("tcgplayer_listing"),
    sku_id: z
      .string()
      .nullable()
      .describe("TCGplayer SKU id. Null when the cards can't be matched to a TCGplayer product."),
    product_id: z.string().nullable(),
    product_line: z.string(),
    set_name: z.string(),
    product_name: z.string(),
    number: z.string(),
    rarity: z.string(),
    condition: z.string().describe("TCGplayer condition and printing, e.g. Near Mint Foil."),
    quantity: z.number().int().describe("Copies in inventory for this SKU."),
    unlisted_quantity: z
      .number()
      .int()
      .describe("Copies not yet sent to TCGplayer. Add these to the TCGplayer quantity."),
    price: z
      .number()
      .nullable()
      .describe("Selling price from the organization's pricing rules, in USD. The highest copy price when copies differ."),
    market_price: z
      .number()
      .nullable()
      .describe("TCGplayer market price for this SKU's condition and printing, in USD. Null when TCGplayer has none."),
    has_mixed_prices: z.boolean().describe("True when copies of this SKU have different selling prices."),
    card_ids: z.array(z.guid()).describe("Every copy in this listing."),
    unlisted_card_ids: z.array(z.guid()).describe("Copies not yet marked as sent to TCGplayer."),
    listed_card_ids: z.array(z.guid()).describe("Copies already sent to TCGplayer."),
    sent_price: z
      .number()
      .nullable()
      .describe("Price last sent to TCGplayer for the listed copies, in USD. Null when none was recorded or the listed copies differ."),
    needs_price_update: z
      .boolean()
      .describe("True when a listed copy's selling price differs from the price last sent to TCGplayer, or no sent price is recorded."),
  })
  .meta({ id: "TcgplayerListing" });

export const apiTcgplayerListingListSchema = listSchema(apiTcgplayerListingSchema).meta({
  id: "TcgplayerListingList",
});

export const apiTcgplayerListingsQuerySchema = z.object({
  collection: z.guid().optional().describe("Only cards in this collection."),
});

export const apiMarkTcgplayerListedBodySchema = z
  .object({
    card_ids: z
      .array(z.guid())
      .min(1)
      .max(PUBLIC_API_TCGPLAYER_LISTED_MAX)
      .describe(`Copies that were sent to TCGplayer, up to ${PUBLIC_API_TCGPLAYER_LISTED_MAX} per request.`),
  })
  .meta({ id: "MarkTcgplayerListedRequest" });

export const apiTcgplayerPricesSentBodySchema = z
  .object({
    prices: z
      .array(
        z.object({
          card_ids: z.array(z.guid()).min(1).describe("Copies whose TCGplayer price was set."),
          price: z
            .number()
            .nonnegative()
            .max(PUBLIC_API_TCGPLAYER_SENT_PRICE_MAX)
            .describe("Price sent to TCGplayer for these copies, in USD."),
        }),
      )
      .min(1)
      .max(PUBLIC_API_TCGPLAYER_PRICES_SENT_MAX)
      .superRefine((groups, context) => {
        const cardIdCount = groups.reduce((total, group) => total + group.card_ids.length, 0);
        if (cardIdCount > PUBLIC_API_TCGPLAYER_PRICES_SENT_CARD_IDS_MAX) {
          context.addIssue({
            code: "custom",
            message: `At most ${PUBLIC_API_TCGPLAYER_PRICES_SENT_CARD_IDS_MAX} card ids in total per request.`,
          });
        }
      })
      .describe(
        `Prices sent to TCGplayer, up to ${PUBLIC_API_TCGPLAYER_PRICES_SENT_MAX} groups and ${PUBLIC_API_TCGPLAYER_PRICES_SENT_CARD_IDS_MAX} card ids in total per request.`,
      ),
  })
  .meta({ id: "RecordTcgplayerPricesSentRequest" });

export const apiTcgplayerPricesSentResultSchema = z
  .object({
    object: z.literal("tcgplayer_prices_sent"),
    updated: z.number().int().describe("Copies whose sent price was recorded."),
  })
  .meta({ id: "RecordTcgplayerPricesSentResult" });

export const apiTcgplayerRecentlyListedSchema = z
  .object({
    object: z.literal("tcgplayer_recently_listed"),
    since: timestamp.describe(`Start of the window, ${TCGPLAYER_RECENTLY_LISTED_WINDOW_HOURS} hours ago.`),
    quantity: z.number().int().describe("Copies marked as sent to TCGplayer since then."),
    batches: z
      .array(
        z.object({
          listed_at: timestamp,
          quantity: z.number().int(),
        }),
      )
      .describe("Copies grouped by when they were marked, oldest first."),
  })
  .meta({ id: "TcgplayerRecentlyListed" });

export const apiMarkTcgplayerListedResultSchema = z
  .object({
    object: z.literal("tcgplayer_listed"),
    updated: z.number().int().describe("Copies marked as listed."),
  })
  .meta({ id: "MarkTcgplayerListedResult" });

const marketplaceKeySchema = z
  .enum(MARKETPLACE_KEYS as [(typeof MARKETPLACE_KEYS)[number], ...(typeof MARKETPLACE_KEYS)[number][]])
  .describe("Marketplace key, e.g. tcgplayer.");

export const apiMarketplaceStockRemovalsQuerySchema = z.object({
  marketplace: marketplaceKeySchema,
});

export const apiMarketplaceStockRemovalSchema = z
  .object({
    object: z.literal("marketplace_stock_removal"),
    removal_ids: z
      .array(z.guid())
      .describe("Pass these to the removed endpoint once the quantity was lowered on the marketplace."),
    marketplace: marketplaceKeySchema,
    name: z.string(),
    set_name: z.string().nullable(),
    collector_number: z.string().nullable(),
    condition: z.string().describe("Mault condition: NM, LP, MP, HP or DMG."),
    is_foil: z.boolean(),
    language: z.string().nullable(),
    quantity: z.number().int().describe("Copies to take off the marketplace listing."),
    reason: z
      .enum(MARKETPLACE_STOCK_REMOVAL_REASONS)
      .describe("removed: the copies left inventory. held: they were set aside for a pick, trade or reservation."),
    tcgplayer_product_id: z.string().nullable(),
    seller_listing_url: z.string().nullable().describe("Where to change the listing on the marketplace, when known."),
    queued_at: timestamp,
  })
  .meta({ id: "MarketplaceStockRemoval" });

export const apiMarketplaceStockRemovalListSchema = listSchema(apiMarketplaceStockRemovalSchema).meta({
  id: "MarketplaceStockRemovalList",
});

export const apiMarketplaceStockRemovedBodySchema = z
  .object({
    marketplace: marketplaceKeySchema,
    removal_ids: z
      .array(z.guid())
      .min(1)
      .max(MARKETPLACE_STOCK_REMOVAL_IDS_MAX)
      .describe(`Removals that were done on the marketplace, up to ${MARKETPLACE_STOCK_REMOVAL_IDS_MAX} per request.`),
  })
  .meta({ id: "MarkMarketplaceStockRemovedRequest" });

export const apiMarketplaceStockRemovedResultSchema = z
  .object({
    object: z.literal("marketplace_stock_removed"),
    removed: z.number().int().describe("Removals cleared from the list."),
  })
  .meta({ id: "MarkMarketplaceStockRemovedResult" });
