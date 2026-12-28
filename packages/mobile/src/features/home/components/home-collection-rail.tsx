import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SectionHeader } from "@/components/ui/section-header";
import { usePrefetchCollectionFirstPage } from "@/hooks/use-prefetch-collection-first-page";
import { useTheme } from "@/hooks/use-theme";
import {
  HOME_COLLECTION_RAIL_PREVIEW_COUNT,
  HOME_COLLECTION_RAIL_PREVIEW_OVERLAP,
  HOME_COLLECTION_RAIL_PREVIEW_WIDTH,
  HOME_COLLECTION_RAIL_TILE_WIDTH,
} from "@/lib/constants/home";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { SCREEN_GUTTER, SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import type { HomeCollectionRailProps } from "@/lib/interfaces/home";
import { absoluteUrl } from "@/lib/url";

export function HomeCollectionRail({ title, collections, action }: HomeCollectionRailProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const prefetchCollectionFirstPage = usePrefetchCollectionFirstPage();
  if (collections.length === 0) return null;
  const previewHeight = HOME_COLLECTION_RAIL_PREVIEW_WIDTH / CARD_ASPECT_RATIO;
  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader
        title={title}
        action={action ? <Button variant="ghost" size="sm" label={action.label} onPress={action.onPress} /> : undefined}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -SCREEN_GUTTER }}
        contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, gap: SPACING.md }}
      >
        {collections.map((collection) => {
          const previews = collection.previewImages.slice(0, HOME_COLLECTION_RAIL_PREVIEW_COUNT);
          const cardCount = t("collection.cardsCount", { count: collection.cardCount });
          return (
            <Pressable
              key={collection.guid}
              accessibilityRole="button"
              accessibilityLabel={[
                collection.name,
                collection.isPrivate ? t("collections.private") : null,
                collection.game?.name,
                cardCount,
              ]
                .filter(Boolean)
                .join(", ")}
              onPress={() => router.push({ pathname: "/collection/[guid]", params: { guid: collection.guid } })}
              onPressIn={() => prefetchCollectionFirstPage(collection.guid)}
              style={({ pressed }) => ({
                width: HOME_COLLECTION_RAIL_TILE_WIDTH,
                gap: SPACING.md,
                padding: SPACING.md,
                borderRadius: SURFACE_RADIUS,
                borderCurve: "continuous",
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              })}
            >
              <View style={{ flexDirection: "row", height: previewHeight, alignItems: "center" }}>
                {previews.length === 0 ? (
                  <View
                    style={{
                      width: HOME_COLLECTION_RAIL_PREVIEW_WIDTH,
                      height: previewHeight,
                      borderRadius: SPACING.xs,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: colors.muted,
                    }}
                  >
                    <Icon name="collections" size={20} color={colors.foregroundSecondary} />
                  </View>
                ) : (
                  previews.map((image, index) => (
                    <View
                      key={`${image}-${index}`}
                      style={{
                        marginLeft: index === 0 ? 0 : -HOME_COLLECTION_RAIL_PREVIEW_OVERLAP,
                        zIndex: previews.length - index,
                        borderRadius: SPACING.xs + 1,
                        borderWidth: 1,
                        borderColor: colors.card,
                      }}
                    >
                      <CardThumbnail imageUrl={absoluteUrl(image)} width={HOME_COLLECTION_RAIL_PREVIEW_WIDTH} />
                    </View>
                  ))
                )}
              </View>
              <View style={{ gap: 2 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                  <AppText weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {collection.name}
                  </AppText>
                  {collection.isPrivate ? <Icon name="lock" size={14} color={colors.foregroundSecondary} /> : null}
                </View>
                <AppText size="xs" tone="secondary" numberOfLines={1}>
                  {[collection.game?.name, cardCount].filter(Boolean).join(" · ")}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
