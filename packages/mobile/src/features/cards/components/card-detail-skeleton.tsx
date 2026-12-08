import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { SectionHeader } from "@/components/ui/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Surface } from "@/components/ui/surface";
import { useTheme } from "@/hooks/use-theme";
import {
  CARD_DETAIL_HEADER_THUMB_WIDTH,
  CARD_DETAIL_SKELETON_COPY_ROWS,
  CARD_DETAIL_SKELETON_DETAIL_ROWS,
  CARD_DETAIL_SKELETON_PRICE_ROWS,
} from "@/lib/constants/cards";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { CARD_ART_RADIUS, FONT_SIZE, SCREEN_GUTTER, SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import { LIST_ROW_MIN_HEIGHT } from "@/lib/constants/ui";
import type { CardDetailSkeletonProps, SkeletonTextLineProps } from "@/lib/interfaces/cards";

function SkeletonTextLine({ fontSize, lineHeight, width }: SkeletonTextLineProps) {
  return (
    <View style={{ height: lineHeight, justifyContent: "center" }}>
      <Skeleton width={width} height={fontSize} />
    </View>
  );
}

export function CardDetailSkeleton({ variant }: CardDetailSkeletonProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const isCopy = variant === "copy";
  const smallLine = { fontSize: FONT_SIZE.sm, lineHeight: Math.round(FONT_SIZE.sm * 1.45) };
  const titleLines = (
    <View style={{ gap: SPACING.xs, flex: isCopy ? 1 : undefined }}>
      <SkeletonTextLine fontSize={FONT_SIZE.xl} lineHeight={Math.round(FONT_SIZE.xl * 1.2)} width="70%" />
      <SkeletonTextLine {...smallLine} width="50%" />
      <SkeletonTextLine fontSize={FONT_SIZE.lg} lineHeight={Math.round(FONT_SIZE.lg * 1.2)} width="30%" />
      {isCopy ? <SkeletonTextLine {...smallLine} width="45%" /> : null}
    </View>
  );
  const imageFrame = (
    <View style={{ aspectRatio: CARD_ASPECT_RATIO, borderRadius: CARD_ART_RADIUS, overflow: "hidden" }}>
      <Skeleton height="100%" radius={0} />
    </View>
  );
  const pricesSection = (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("cardDetail.prices")} />
      <Surface>
        {Array.from({ length: CARD_DETAIL_SKELETON_PRICE_ROWS }).map((_, index) => (
          <View
            key={index}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: SPACING.sm,
            }}
          >
            <SkeletonTextLine {...smallLine} width={96} />
            <SkeletonTextLine fontSize={FONT_SIZE.lg} lineHeight={Math.round(FONT_SIZE.lg * 1.2)} width={72} />
          </View>
        ))}
      </Surface>
    </View>
  );
  if (isCopy) {
    return (
      <>
        <View style={{ flexDirection: "row", gap: SPACING.lg, alignItems: "flex-start" }}>
          <View style={{ width: CARD_DETAIL_HEADER_THUMB_WIDTH }}>{imageFrame}</View>
          {titleLines}
        </View>
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("cardDetail.thisCopy")} />
          <View style={{ backgroundColor: colors.card, borderRadius: SURFACE_RADIUS, paddingVertical: 4 }}>
            {Array.from({ length: CARD_DETAIL_SKELETON_COPY_ROWS }).map((_, index) => (
              <View
                key={index}
                style={{
                  minHeight: LIST_ROW_MIN_HEIGHT,
                  paddingHorizontal: SCREEN_GUTTER,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <SkeletonTextLine {...smallLine} width={88} />
                <SkeletonTextLine {...smallLine} width={72} />
              </View>
            ))}
          </View>
        </View>
        {pricesSection}
      </>
    );
  }
  return (
    <>
      {titleLines}
      <View style={{ flexDirection: "row", gap: SPACING.md, alignItems: "flex-start" }}>
        <View style={{ flex: 1 }}>{imageFrame}</View>
      </View>
      {pricesSection}
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("cardDetail.details")} />
        <Surface style={{ gap: 6 }}>
          {Array.from({ length: CARD_DETAIL_SKELETON_DETAIL_ROWS }).map((_, index) => (
            <SkeletonTextLine key={index} {...smallLine} width={index % 2 === 0 ? "75%" : "60%"} />
          ))}
        </Surface>
      </View>
    </>
  );
}
