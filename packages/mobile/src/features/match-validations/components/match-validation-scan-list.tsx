import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { CardArt } from "@/components/cards/card-art";
import { useTranslation } from "react-i18next";
import { FlatList, View } from "react-native";
import { PullToRefreshControl } from "@/components/ui/pull-to-refresh-control";
import { AppText } from "@/components/ui/app-text";
import { EmptyState } from "@/components/ui/empty-state";
import { MatchValidationScanListSkeleton } from "@/features/match-validations/components/match-validation-scan-list-skeleton";
import { Pill } from "@/components/ui/pill";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { ListLoadingFooter } from "@/components/ui/list-loading-footer";
import { Surface } from "@/components/ui/surface";
import {
  authHeadersQueryOptions,
  matchValidationScansQueryOptions,
} from "@/features/match-validations/api/match-validations";
import { useTheme } from "@/hooks/use-theme";
import { CARD_ASPECT_RATIO, LIST_END_THRESHOLD } from "@/lib/constants/collections";
import { MATCH_VALIDATION_STATUS_TONES, MATCH_VALIDATION_THUMBNAIL_WIDTH } from "@/lib/constants/match-validations";
import { CARD_THUMBNAIL_RADIUS, SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { MatchValidationGameFilterProps, MatchValidationScanRowProps } from "@/lib/interfaces/match-validations";
import { absoluteUrl } from "@/lib/url";

function MatchValidationScanRow({ scan, authHeaders }: MatchValidationScanRowProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const cardName = scan.cardName ?? t("matchValidations.unknownCard");
  const thumbnailUrl = absoluteUrl(`/api/match-validations/scans/${scan.scanId}/thumbnail`);
  const catalogUrl = absoluteUrl(scan.catalogImageUrl);
  const thumbnailFrame = {
    width: MATCH_VALIDATION_THUMBNAIL_WIDTH,
    aspectRatio: CARD_ASPECT_RATIO,
    borderRadius: CARD_THUMBNAIL_RADIUS,
    overflow: "hidden" as const,
    backgroundColor: colors.muted,
  };
  return (
    <Surface style={{ flexDirection: "row", gap: SPACING.md }}>
      <View style={{ flexDirection: "row", gap: SPACING.xs }}>
        <View style={thumbnailFrame}>
          {thumbnailUrl && authHeaders ? (
            <Image
              source={{ uri: thumbnailUrl, headers: authHeaders }}
              style={{ flex: 1 }}
              contentFit="fill"
              accessibilityLabel={t("matchValidations.scanPhotoAlt", { name: cardName })}
            />
          ) : null}
        </View>
        <View style={thumbnailFrame}>
          {catalogUrl ? (
            <CardArt
              imageUrl={catalogUrl}
              style={{ flex: 1 }}
              contentFit="cover"
              accessibilityLabel={t("matchValidations.matchedCardAlt", { name: cardName })}
            />
          ) : null}
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: SPACING.xs }}>
        <AppText weight="medium" numberOfLines={1}>
          {cardName}
        </AppText>
        <AppText size="xs" tone="secondary" numberOfLines={1}>
          {[scan.setName ?? scan.setCode, scan.collectorNumber].filter(Boolean).join(" · ")}
        </AppText>
        <Pill tone={MATCH_VALIDATION_STATUS_TONES[scan.status]} label={t(`matchValidations.statuses.${scan.status}`)} />
        <AppText size="xs" tone="secondary">
          {t("matchValidations.tallies", {
            correct: scan.correctCount,
            incorrect: scan.incorrectCount,
            badScan: scan.badScanCount,
          })}
        </AppText>
        {scan.yourVerdict ? (
          <AppText size="xs" tone="secondary">
            {t("matchValidations.yourVerdict", { verdict: t(`matchValidations.actions.${scan.yourVerdict}`) })}
          </AppText>
        ) : null}
      </View>
    </Surface>
  );
}

export function MatchValidationScanList({ gameKey }: MatchValidationGameFilterProps) {
  const { t } = useTranslation();
  const scans = useInfiniteQuery(matchValidationScansQueryOptions(gameKey));
  const { data: authHeaders } = useQuery(authHeadersQueryOptions);
  const items = scans.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <FlatList
      accessibilityLabel={t("matchValidations.scans.listLabel")}
      data={items}
      keyExtractor={(scan) => scan.scanId}
      contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SPACING.md, paddingBottom: SPACING.xxl, gap: SPACING.md }}
      onEndReachedThreshold={LIST_END_THRESHOLD}
      onEndReached={() => {
        if (scans.hasNextPage && !scans.isFetchingNextPage) void scans.fetchNextPage();
      }}
      refreshControl={
        <PullToRefreshControl
          onRefresh={() => scans.refetch()}
        />
      }
      ListEmptyComponent={
        scans.isError ? (
          <QueryErrorState error={scans.error} onRetry={() => void scans.refetch()} isRetrying={scans.isFetching} />
        ) : scans.isPending ? (
          <MatchValidationScanListSkeleton />
        ) : (
          <EmptyState
            icon="collections"
            title={t("matchValidations.scans.empty.title")}
            description={t("matchValidations.scans.empty.description")}
          />
        )
      }
      ListFooterComponent={
        scans.isFetchingNextPage ? <ListLoadingFooter /> : undefined
      }
      renderItem={({ item }) => <MatchValidationScanRow scan={item} authHeaders={authHeaders} />}
    />
  );
}
