import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { FlatList } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { buildWrappedSlides, hasWrappedStory, rarityHexColor, rarityLabel, summarizeScanSessionRecap } from "@magic-vault/shared";
import { CardRow } from "@/components/cards/card-row";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroupItem } from "@/components/ui/list-group-item";
import { Sheet } from "@/components/ui/sheet";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { useMobileScanToolsEnabled } from "@/features/scanner/api/use-mobile-scan-tools-enabled";
import { SessionStats } from "@/features/scanner/components/session-stats";
import { SessionStory } from "@/features/scanner/components/session-story";
import { openSessionRecapWith } from "@/features/scanner/lib/session-recap-store";
import { billingQueryOptions } from "@/features/org/api/billing";
import { SESSION_RECAP_ROUTE } from "@/lib/constants/scanner";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { SessionScansSheetProps } from "@/lib/interfaces/scanner";
import { runAfterSheetsDismissed } from "@/lib/sheet-presentation";
import { absoluteUrl } from "@/lib/url";

export function SessionScansSheet({
  visible,
  entries,
  collectionGuid,
  collectionName,
  gameKey,
  onClose: closeSheet,
  onOpenCard,
}: SessionScansSheetProps) {
  const { t, i18n } = useTranslation();
  const pricing = usePricing();
  const hasScanTools = useMobileScanToolsEnabled();
  const orgId = useActiveOrgId();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(orgId));
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const playsFullScreenRecap = billing?.featureFlags?.sessionRecapStory === true;
  const [isStoryOpen, setIsStoryOpen] = useState(false);
  const { priceOf } = pricing;
  const recap = useMemo(
    () =>
      summarizeScanSessionRecap(
        entries,
        ({ card, isFoil, foilType, stamp, condition }) =>
          card ? priceOf(card, { isFoil: !!isFoil, foilType, stamp }, condition) : null,
        (rarity) => ({ label: rarityLabel(rarity), bg: rarityHexColor(rarity, gameKey) }),
        gameKey,
      ),
    [entries, priceOf, gameKey],
  );
  const slides = useMemo(
    () =>
      buildWrappedSlides(
        recap.stats,
        recap.activeMs,
        Math.max(0, recap.scanCount - 1),
        orgSettings?.sessionWrappedEnabled ?? true,
      ),
    [recap, orgSettings?.sessionWrappedEnabled],
  );
  const openSummary = () => {
    if (!playsFullScreenRecap) {
      setIsStoryOpen(true);
      return;
    }
    openSessionRecapWith({ slides, recap, collectionName });
    closeSheet();
    runAfterSheetsDismissed(() => router.push(SESSION_RECAP_ROUTE));
  };
  const onClose = () => {
    setIsStoryOpen(false);
    closeSheet();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={isStoryOpen ? t("scan.stats.openSummary") : t("scan.sessionScans.title")}
      description={t("scan.sessionCount", { count: entries.length })}
      scrollable={false}
      footer={
        collectionGuid && !isStoryOpen ? (
          <Button
            variant="secondary"
            icon="collections"
            label={t("scan.sessionScans.openCollection")}
            onPress={() => {
              onClose();
              router.push({ pathname: "/collection/[guid]", params: { guid: collectionGuid } });
            }}
          />
        ) : undefined
      }
    >
      {isStoryOpen ? (
        <SessionStory
          slides={slides}
          recap={recap}
          collectionName={collectionName}
          onDone={() => setIsStoryOpen(false)}
        />
      ) : (
      <FlatList
        style={{ flexShrink: 1 }}
        data={entries}
        keyExtractor={(item) => item.scanId}
        contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.md }}
        ListHeaderComponent={
          hasScanTools && recap.scanCount > 0 ? (
            <SessionStats
              recap={recap}
              onOpenSummary={hasWrappedStory(slides) ? openSummary : undefined}
            />
          ) : undefined
        }
        ListEmptyComponent={<EmptyState icon="scan" title={t("scan.sessionScans.empty")} />}
        renderItem={({ item, index }) => {
          const price = item.card
            ? pricing.priceOf(
                item.card,
                { isFoil: !!item.isFoil, foilType: item.foilType, stamp: item.stamp },
                item.condition,
              )
            : null;
          const time = new Date(item.scannedAt).toLocaleTimeString(i18n.language, { hour: "numeric", minute: "2-digit" });
          return (
            <ListGroupItem index={index} count={entries.length}>
              <CardRow
                name={item.card?.name ?? t("scan.sessionScans.noMatch")}
                subtitle={[
                  item.binNumber != null ? t("scan.sessionScans.bin", { number: item.binNumber }) : null,
                  item.card ? item.card.setName : t("scan.sessionScans.identify"),
                  time,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                imageUrl={absoluteUrl(item.card?.image?.small ?? item.capturedImageUrl)}
                isScanPhoto={!item.card?.image?.small}
                price={price != null ? pricing.format(price) : null}
                lowConfidence={item.lowConfidence}
                onPress={
                  collectionGuid
                    ? () => {
                        onClose();
                        const params = { scanId: item.scanId, guid: collectionGuid };
                        if (item.card) router.push({ pathname: "/card/[scanId]", params });
                        else router.push({ pathname: "/unmatched-card", params });
                      }
                    : item.card && onOpenCard
                      ? () => {
                          onClose();
                          onOpenCard(item);
                        }
                      : undefined
                }
              />
            </ListGroupItem>
          );
        }}
      />
      )}
    </Sheet>
  );
}
