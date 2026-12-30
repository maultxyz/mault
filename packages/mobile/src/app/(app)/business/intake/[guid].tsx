import { router, useLocalSearchParams } from "expo-router";
import { IntakeLotDetail } from "@/features/business/components/intake-lot-detail";

export default function IntakeLotScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  return <IntakeLotDetail guid={guid} onBack={() => router.back()} onClosed={() => router.back()} />;
}
