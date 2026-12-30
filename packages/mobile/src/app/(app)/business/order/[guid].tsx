import { router, useLocalSearchParams } from "expo-router";
import { OrderDetail } from "@/features/business/components/order-detail";

export default function OrderScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  return <OrderDetail guid={guid} onBack={() => router.back()} onClosed={() => router.back()} />;
}
