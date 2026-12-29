import {
  CARD_MATCH_INDEX_LOADING_MESSAGE,
  CARD_MATCH_SEARCH_BUSY_MESSAGE,
} from "./constants/card-search";

export class CardMatchUnavailableError extends Error {
  readonly clientMessage: string;

  constructor(message: string, clientMessage: string) {
    super(message);
    this.name = new.target.name;
    this.clientMessage = clientMessage;
  }
}

export class CardMatchIndexLoadingError extends CardMatchUnavailableError {
  constructor(gameKey: string, lang: string) {
    super(`Card matching for ${gameKey}/${lang} is still loading.`, CARD_MATCH_INDEX_LOADING_MESSAGE);
  }
}

export class CardMatchSearchBusyError extends CardMatchUnavailableError {
  constructor(waitingSearchCount: number) {
    super(`${waitingSearchCount} card searches are already waiting.`, CARD_MATCH_SEARCH_BUSY_MESSAGE);
  }
}
