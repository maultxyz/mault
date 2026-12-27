import type { CreateCollectionPrefill } from "@/lib/interfaces/collections";
import { CARD_SEARCH_ALL_LANGUAGES, type Collection } from "@magic-vault/shared";

export function intakeCollectionPrefill(
  source: Collection | null | undefined,
  name: string,
): CreateCollectionPrefill | null {
  if (!source?.game) return null;
  return {
    gameKey: source.game.key,
    lang: source.matchAllLanguages ? CARD_SEARCH_ALL_LANGUAGES : source.lang,
    name,
  };
}
