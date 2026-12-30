import { router, useLocalSearchParams } from "expo-router";
import { CollectionDetail } from "@/features/collections/components/collection-detail";

export default function CollectionScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  return <CollectionDetail guid={guid} onBack={() => router.back()} onDeleted={() => router.back()} />;
}
