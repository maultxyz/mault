import { router } from "expo-router";
import { GlobalSearchView } from "@/features/search/components/global-search-view";

export default function AddCardScreen() {
  return <GlobalSearchView onBack={() => router.back()} />;
}
