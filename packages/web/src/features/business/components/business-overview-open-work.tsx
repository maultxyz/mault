import { BusinessOverviewRow } from "@/features/business/components/business-overview-row";
import {
  BUSINESS_OVERVIEW_SECTION_HEADING_CLASS,
  intakeLotPath,
  picksPath,
} from "@/lib/constants/business";
import type { BusinessOverviewOpenWorkProps } from "@/lib/interfaces/business";
import { bulkJobLabel, bulkJobPercent } from "@magic-vault/shared";
import { IconCash, IconPackageExport } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function BusinessOverviewOpenWork({ overview }: BusinessOverviewOpenWorkProps) {
  const { t } = useTranslation("business");
  const { t: tCommon } = useTranslation("common");
  const { latestOpenLots } = overview.intake;
  const { latestOpenPicks } = overview.picks;

  return (
    <>
      {latestOpenLots.length > 0 && (
        <section aria-labelledby="business-open-intake-heading" className="flex flex-col gap-2">
          <h2 id="business-open-intake-heading" className={BUSINESS_OVERVIEW_SECTION_HEADING_CLASS}>
            {t("views.intake")}
          </h2>
          <ul className="flex flex-col rounded-card border bg-card p-3">
            {latestOpenLots.map((lot) => (
              <BusinessOverviewRow
                key={lot.guid}
                to={intakeLotPath(lot.guid)}
                icon={IconCash}
                title={lot.customerName}
                description={
                  lot.bulkJob?.hasFailed
                    ? tCommon("bulkJobs.stoppedHint")
                    : lot.bulkJob
                      ? tCommon(`bulkJobs.status.${bulkJobLabel(lot.bulkJob)}`, {
                          percent: bulkJobPercent(lot.bulkJob),
                        })
                      : t("overview.cards", { count: lot.cardCount })
                }
              />
            ))}
          </ul>
        </section>
      )}
      {latestOpenPicks.length > 0 && (
        <section aria-labelledby="business-open-picks-heading" className="flex flex-col gap-2">
          <h2 id="business-open-picks-heading" className={BUSINESS_OVERVIEW_SECTION_HEADING_CLASS}>
            {t("views.picks")}
          </h2>
          <ul className="flex flex-col rounded-card border bg-card p-3">
            {latestOpenPicks.map((pick) => (
              <BusinessOverviewRow
                key={pick.guid}
                to={picksPath(pick.guid)}
                icon={IconPackageExport}
                title={pick.name}
                description={t("overview.picks.progress", { picked: pick.picked, total: pick.quantity })}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
