import { useCollections } from "@/features/collections/api/use-collections";
import { publicGamesQueryOptions } from "@/features/trade-offers/api/public-trade-offers";
import { LOOKING_FOR_DEFAULT_LANGUAGE } from "@/lib/constants/looking-for-list";
import type { LookingForCatalogChoice } from "@/lib/interfaces/looking-for-list";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

export function useLookingForCatalogChoice(): LookingForCatalogChoice {
  const { activeCollection } = useCollections();
  const { data: games = [] } = useQuery(publicGamesQueryOptions);
  const [chosenGameKey, chooseGame] = useState<string | null>(null);
  const [chosenLanguage, chooseLanguage] = useState<string | null>(null);
  const preferredGameKey = chosenGameKey ?? activeCollection?.game?.key;
  const game = games.find((candidate) => candidate.key === preferredGameKey) ?? games[0];
  const languages = game?.languages ?? [];
  const language =
    chosenLanguage && languages.includes(chosenLanguage)
      ? chosenLanguage
      : languages.includes(LOOKING_FOR_DEFAULT_LANGUAGE)
        ? LOOKING_FOR_DEFAULT_LANGUAGE
        : (languages[0] ?? LOOKING_FOR_DEFAULT_LANGUAGE);
  return {
    games,
    gameKey: game?.key ?? "",
    gameName: game?.name ?? "",
    languages,
    language,
    chooseGame,
    chooseLanguage,
  };
}
