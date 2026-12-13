import type { QueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import type { PlayingCard } from "@magic-vault/shared";
import { rememberCatalogCard } from "@/features/search/api/catalog-card-search";

export function openCatalogCard(queryClient: QueryClient, gameKey: string, card: PlayingCard): void {
  rememberCatalogCard(queryClient, gameKey, card);
  router.push({ pathname: "/catalog-card", params: { id: card.id, gameKey } });
}
