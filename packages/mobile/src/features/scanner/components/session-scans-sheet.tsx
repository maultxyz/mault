import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { FlatList } from "react-native";
import { CardRow } from "@/components/cards/card-row";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroupItem } from "@/components/ui/list-group-item";
import { Sheet } from "@/components/ui/sheet";
import { usePricing } from "@/hooks/use-pricing";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { SessionScansSheetProps } from "@/lib/interfaces/scanner";
import { absoluteUrl } from "@/lib/url";

export function SessionScansSheet({ visible, entries, collectionGuid, onClose, onOpenCard }: SessionScansSheetProps) {
  const { t, i18n } = useTranslation();
  const pricing = usePricing();

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t("scan.sessionScans.title")}
      description={t("scan.sessionCount", { count: entries.length })}
      scrollable={false}
      footer={
        collectionGuid ? (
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
      <FlatList
        style={{ flexShrink: 1 }}
        data={entries}
        keyExtractor={(item) => item.scanId}
        contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.md }}
        ListEmptyComponent={<EmptyState icon="scan" title={t("scan.sessionScans.empty")} />}
        renderItem={({ item, index }) => {
          const price = item.card ? pricing.priceOf(item.card) : null;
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
    </Sheet>
  );
}
