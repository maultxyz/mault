export const TRADE_OFFER_NOT_PENDING_MESSAGE = "This trade offer was already answered or no longer exists.";
export const TRADE_OFFER_WANTED_CARDS_HELD_MESSAGE = "Some cards in this offer are now on a pick list or reserved by a customer. Decline the offer, or free those cards first.";
export const TRADE_OFFER_WANTED_CARDS_GONE_MESSAGE = "Some cards in this offer are no longer in your inventory. Decline the offer and ask for a new one.";
export const TRADE_OFFER_INVALID_MESSAGE = "Invalid trade offer.";
export const IN_PERSON_TRADE_INVALID_MESSAGE = "Add at least one card or cash amount, and pick a collection for the cards you get.";
export const IN_PERSON_TRADE_COLLECTION_NOT_FOUND_MESSAGE = "The collection for the cards you get no longer exists.";
export const IN_PERSON_TRADE_GIVEN_NOT_FOUND_MESSAGE = "A card you're giving is no longer in your inventory, is on a pick list or is reserved by a customer.";
export const IN_PERSON_TRADE_RECEIVED_NOT_FOUND_MESSAGE = "A card you're getting couldn't be found in that collection's game.";
export const TRADE_OFFER_CONTACT_REQUIRED_MESSAGE = "Add how the owner can reach you.";
export const TRADE_OFFER_PRICES_HIDDEN_MESSAGE = "This link doesn't show prices.";
export const TRADE_OFFER_GUEST_KEY_MESSAGE = "Missing or invalid guest key.";
export const TRADE_OFFER_GUEST_LIMIT_MESSAGE = "You have too many open trade offers on this link.";
export const TRADE_OFFER_WANTED_NOT_FOUND_MESSAGE = "A card you asked for is no longer available.";
export const TRADE_OFFER_OFFERED_NOT_FOUND_MESSAGE = "A card you offered couldn't be found.";
export const TRADE_OFFER_ACCOUNT_REQUIRED_MESSAGE = "Log in to send a trade offer on this link.";
export const TRADE_OFFER_OWN_ORG_MESSAGE = "You can't send a trade offer to your own organization.";
export const TRADE_OFFER_UNKNOWN_GAME_MESSAGE = "Unknown game.";
export const TRADE_OFFER_PRINTINGS_NAME_MESSAGE = "Choose a card to see its printings.";
export const TRADE_OFFERS_NOT_ALLOWED_MESSAGE = "Trade offers can only be sent from a trade link.";
export const DECLINE_UNAVAILABLE_TRADE_OFFERS_INVALID_MESSAGE = "Choose the trade offers to decline.";
export const TRADE_OFFER_NOT_FOUND_MESSAGE = "This trade offer no longer exists.";
export const TRADE_OFFER_NOTHING_TO_PICK_MESSAGE = "This trade offer has no cards left to pick.";
export const TRADE_OFFER_INVALID_ACCEPT_MESSAGE = "Invalid trade offer answer.";
export const TRADE_OFFER_INVALID_PICKED_MESSAGE = "Invalid list of picked cards.";
export const TRADE_OFFER_CLAIM_RATE_LIMITED_MESSAGE = "Too many attempts to link trade offers. Try again in a minute.";
export const TRADE_OFFER_CLAIM_RATE_LIMIT_REQUESTS = 10;
export const TRADE_OFFER_CLAIM_RATE_LIMIT_WINDOW_MS = 60_000;
export const TRADE_OFFER_CLAIM_RATE_LIMIT_MAX_ENTRIES = 10_000;

export const TRADE_OFFER_PENDING_PER_ORG_HOURLY_MAX = 50;
export const TRADE_OFFER_PENDING_PER_ORG_WINDOW_MS = 60 * 60 * 1000;

export const OWNER_TRADE_OFFERS_CACHE_TTL_MS = 30_000;
export const OWNER_TRADE_OFFERS_CACHE_MAX_ENTRIES = 1_000;
export const TRADE_OFFER_RECEIVE_INVALID_MESSAGE = "Choose a collection to add the cards to.";
export const TRADE_OFFER_RECEIVE_UNAVAILABLE_MESSAGE =
  "These cards were already added, or the offer isn't accepted.";
export const TRADE_OFFER_RECEIVE_WRONG_GAME_MESSAGE =
  "None of the offered cards belong to this collection's game and language.";
export const TRADE_OFFER_CREATE_LOCK_PREFIX = "trade_offer_create:";
export const TRADE_OFFER_ANONYMOUS_PENDING_PER_ORG_HOURLY_MAX = 20;
export const TRADE_OFFER_COUNTER_INVALID_MESSAGE = "Invalid counter offer.";
export const TRADE_OFFER_NOT_COUNTERABLE_MESSAGE = "This trade offer can't be countered. It was answered, already countered, or sent without an account.";
export const TRADE_OFFER_COUNTER_WANTED_NOT_FOUND_MESSAGE = "Some of your cards in this counter offer are no longer available.";
export const TRADE_OFFER_COUNTER_OFFERED_NOT_FOUND_MESSAGE = "Some cards you asked for couldn't be found.";
export const TRADE_OFFER_COUNTER_NOT_FOUND_MESSAGE = "This counter offer was already answered or no longer exists.";
export const TRADE_OFFER_COUNTER_CARDS_UNAVAILABLE_MESSAGE = "Some cards in this counter offer are no longer available, so it can't be accepted. Decline it or ask the shop for a new offer.";
export const TRADE_OFFER_DECLINES_SEEN_INVALID_MESSAGE = "Choose which declined trade offers to dismiss.";
