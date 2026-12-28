import { BusinessOverviewRow } from "@/features/business/components/business-overview-row";
import {
  BUSINESS_OVERVIEW_LIST_CLASS,
  BUSINESS_OVERVIEW_SECTION_HEADING_CLASS,
  BUSINESS_STAGE_ICONS,
  INTAKE_PATH,
  intakeLotPath,
  PICKS_PATH,
  picksPath,
} from "@/lib/constants/business";
import type { BusinessOverviewSectionProps } from "@/lib/interfaces/business";
import { bulkJobLabel, bulkJobPercent, type BusinessOverviewIntakeLot } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function BusinessOverviewInProgress({ overview }: BusinessOverviewSectionProps) {
  const { t } = useTranslation("business");
  const { t: tCommon } = useTranslation("common");
  const { latestOpenPicks, openPickCount } = overview.picks;
  const { latestOpenLots, openLotCount } = overview.intake;
  const otherPickCount = openPickCount - latestOpenPicks.length;
  const otherLotCount = openLotCount - latestOpenLots.length;

  const lotMeta = ({ bulkJob, cardCount }: BusinessOverviewIntakeLot) =>
    bulkJob?.hasFailed
      ? tCommon("bulkJobs.stoppedHint")
      : bulkJob
        ? tCommon(`bulkJobs.status.${bulkJobLabel(bulkJob)}`, { percent: bulkJobPercent(bulkJob) })
        : t("overview.cards", { count: cardCount });

  return (
    <section
      aria-labelledby="business-in-progress-heading"
      className="flex min-w-0 flex-col gap-2 md:gap-1.5"
    >
      <h2 id="business-in-progress-heading" className={BUSINESS_OVERVIEW_SECTION_HEADING_CLASS}>
        {t("overview.inProgress.heading")}
      </h2>
      <ul className={BUSINESS_OVERVIEW_LIST_CLASS}>
        {latestOpenPicks.map((pick) => (
          <BusinessOverviewRow
            key={pick.guid}
            to={picksPath(pick.guid)}
            icon={BUSINESS_STAGE_ICONS.orders}
            title={pick.name}
            meta={
              pick.quantity > 0 && pick.picked >= pick.quantity
                ? t("overview.inProgress.readyToComplete")
                : t("overview.picks.progress", { picked: pick.picked, total: pick.quantity })
            }
          />
        ))}
        {otherPickCount > 0 && (
          <BusinessOverviewRow
            to={PICKS_PATH}
            icon={BUSINESS_STAGE_ICONS.orders}
            title={t("overview.inProgress.morePicks", { count: otherPickCount })}
          />
        )}
        {latestOpenLots.map((lot) => (
          <BusinessOverviewRow
            key={lot.guid}
            to={intakeLotPath(lot.guid)}
            icon={BUSINESS_STAGE_ICONS.intake}
            title={lot.customerName}
            meta={lotMeta(lot)}
          />
        ))}
        {otherLotCount > 0 && (
          <BusinessOverviewRow
            to={INTAKE_PATH}
            icon={BUSINESS_STAGE_ICONS.intake}
            title={t("overview.inProgress.moreIntakes", { count: otherLotCount })}
          />
        )}
      </ul>
    </section>
  );
}
