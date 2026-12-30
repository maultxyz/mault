import { router, useLocalSearchParams } from "expo-router";
import { StorageLocationDetail } from "@/features/storage/components/storage-location-detail";

export default function StorageLocationScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  return <StorageLocationDetail guid={guid} onBack={() => router.back()} onDeleted={() => router.back()} />;
}
