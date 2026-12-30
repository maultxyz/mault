import type { ViewStyle } from "react-native";
import { useLayoutClass } from "@/hooks/use-layout-class";
import { READABLE_CONTENT_MAX_WIDTH } from "@/lib/constants/layout";

export function useReadableContentStyle(): ViewStyle | undefined {
  const { isRegularWidth } = useLayoutClass();
  return isRegularWidth ? { width: "100%", maxWidth: READABLE_CONTENT_MAX_WIDTH, alignSelf: "center" } : undefined;
}
