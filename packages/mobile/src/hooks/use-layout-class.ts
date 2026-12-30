import { useQuery } from "@tanstack/react-query";
import { useWindowDimensions } from "react-native";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { REGULAR_WIDTH_MIN, SPLIT_VIEW_MIN_WIDTH } from "@/lib/constants/layout";
import type { LayoutClass } from "@/lib/interfaces/ui";

export function useLayoutClass(): LayoutClass {
  const { width, height } = useWindowDimensions();
  const { data: billing } = useQuery(billingQueryOptions(useActiveOrgId()));
  const isTabletLayoutEnabled = billing?.featureFlags?.tabletLayouts === true;
  const isRegularWidth = isTabletLayoutEnabled && width >= REGULAR_WIDTH_MIN;
  return {
    width,
    height,
    isRegularWidth,
    showsSplitView: isRegularWidth && width >= SPLIT_VIEW_MIN_WIDTH,
    isLandscape: width > height,
  };
}
