import { Dimensions, Platform } from "react-native";
import { TABLET_MIN_SHORTEST_SIDE } from "@/lib/constants/layout";

export function isTabletDevice(): boolean {
  if (Platform.OS === "ios") return Platform.isPad;
  const { width, height } = Dimensions.get("screen");
  return Math.min(width, height) >= TABLET_MIN_SHORTEST_SIDE;
}
