import { View } from "react-native";
import { Skeleton } from "@/components/ui/skeleton";
import { Surface } from "@/components/ui/surface";
import { TextLineSkeleton } from "@/components/ui/text-line-skeleton";
import { usePanelWidth } from "@/hooks/use-panel-width";
import { QR_CODE_MAX_SIZE } from "@/lib/constants/share-links";
import { RADIUS, SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";

export function ShareLinkQrSkeleton() {
  const panelWidth = usePanelWidth();
  const qrSize = Math.min(panelWidth - SCREEN_GUTTER * 4, QR_CODE_MAX_SIZE);
  return (
    <Surface style={{ alignItems: "center", gap: SPACING.md }}>
      <View style={{ alignItems: "center", gap: SPACING.xs, width: "100%" }}>
        <TextLineSkeleton size="lg" width="45%" />
        <TextLineSkeleton size="xs" width="60%" />
      </View>
      <Skeleton width={qrSize} height={qrSize} radius={RADIUS.md} />
      <TextLineSkeleton size="sm" width="80%" />
    </Surface>
  );
}
