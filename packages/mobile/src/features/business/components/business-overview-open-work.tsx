import { bulkJobLabel, bulkJobPercent } from "@magic-vault/shared";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { SPACING } from "@/lib/constants/theme";
import type { BusinessOverviewOpenWorkProps } from "@/lib/interfaces/business";

export function BusinessOverviewOpenWork({ overview }: BusinessOverviewOpenWorkProps) {
  const { t } = useTranslation();
  const { latestOpenLots } = overview.intake;
  const { latestOpenPicks } = overview.picks;
  return (
    <>
      {latestOpenLots.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("business.views.intake")} />
          <ListGroup>
            {latestOpenLots.map((lot) => (
              <ListRow
                key={lot.guid}
                icon="coins"
                title={lot.customerName}
                subtitle={
                  lot.bulkJob
                    ? lot.bulkJob.hasFailed
                      ? t("bulkJobs.stoppedHint")
                      : t("bulkJobs.counts", {
                          processed: lot.bulkJob.processedCount,
                          total: lot.bulkJob.totalCount,
                        })
                    : undefined
                }
                value={
                  lot.bulkJob?.hasFailed
                    ? t("bulkJobs.stopped")
                    : lot.bulkJob
                      ? t(`bulkJobs.status.${bulkJobLabel(lot.bulkJob)}`, { percent: bulkJobPercent(lot.bulkJob) })
                      : t("business.overview.cards", { count: lot.cardCount })
                }
                onPress={() => router.push({ pathname: "/business/intake/[guid]", params: { guid: lot.guid } })}
              />
            ))}
          </ListGroup>
        </View>
      ) : null}
      {latestOpenPicks.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("business.views.picks")} />
          <ListGroup>
            {latestOpenPicks.map((pick) => (
              <ListRow
                key={pick.guid}
                icon="checkAll"
                title={pick.name}
                titleNumberOfLines={2}
                value={t("business.overview.picks.progress", { picked: pick.picked, total: pick.quantity })}
                onPress={() => router.push({ pathname: "/business/order/[guid]", params: { guid: pick.guid } })}
              />
            ))}
          </ListGroup>
        </View>
      ) : null}
    </>
  );
}
