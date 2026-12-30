import { router } from "expo-router";

export function openUnmarkedCards(collectionGuid: string): void {
  router.push({ pathname: "/collection/[guid]", params: { guid: collectionGuid, listingReadiness: "notReady" } });
}
