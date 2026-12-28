import { EmptyState } from "@/components/empty-state";
import { useBilling } from "@/features/billing/api/use-billing";
import { useStaffReportAvailable } from "@/features/business/api/use-staff-report-available";
import { BusinessReportPage } from "@/features/business/components/business-report-page";
import { StaffReportView } from "@/features/business/components/staff-report";
import { BUSINESS_OVERVIEW_RANGE_PARAM, BUSINESS_STAFF_VIEW } from "@/lib/constants/business";
import { STATS_DEFAULT_RANGE, STATS_RANGES } from "@magic-vault/shared";
import { IconUsers } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

export default function BusinessStaffRoute() {
  const { t } = useTranslation("business");
  const [params, setParams] = useSearchParams();
  const isAvailable = useStaffReportAvailable();
  const { billing } = useBilling();
  const range =
    STATS_RANGES.find((value) => value === params.get(BUSINESS_OVERVIEW_RANGE_PARAM)) ??
    STATS_DEFAULT_RANGE;
  return (
    <BusinessReportPage view={BUSINESS_STAFF_VIEW} description={t("reports.staff.description")}>
      {isAvailable ? (
        <StaffReportView
          range={range}
          onRangeChange={(next) =>
            setParams(next === STATS_DEFAULT_RANGE ? {} : { [BUSINESS_OVERVIEW_RANGE_PARAM]: next }, {
              replace: true,
            })
          }
        />
      ) : (
        billing && (
          <EmptyState
            icon={IconUsers}
            title={t("reports.staff.unavailable")}
            description={t("reports.staff.unavailableDescription")}
          />
        )
      )}
    </BusinessReportPage>
  );
}
