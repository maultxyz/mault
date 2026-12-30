import { router, useLocalSearchParams } from "expo-router";
import { CollectionDetail } from "@/features/collections/components/collection-detail";

export default function CollectionScreen() {
  const { guid, listingReadiness } = useLocalSearchParams<{ guid: string; listingReadiness?: string }>();
  return <CollectionDetail guid={guid} listingReadiness={listingReadiness} onBack={() => router.back()} onDeleted={() => router.back()} />;
}
