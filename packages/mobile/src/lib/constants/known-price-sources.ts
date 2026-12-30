import { KNOWN_PRICE_SOURCES_HEADER, PRICE_SOURCES } from "@magic-vault/shared";

export const KNOWN_PRICE_SOURCES_HEADERS: Record<string, string> = {
  [KNOWN_PRICE_SOURCES_HEADER]: PRICE_SOURCES.join(","),
};
