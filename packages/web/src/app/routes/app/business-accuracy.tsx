import { AccuracyReportView } from "@/features/business/components/accuracy-report";
import { BusinessReportPage } from "@/features/business/components/business-report-page";
import {
  BUSINESS_ACCURACY_VIEW,
  BUSINESS_OVERVIEW_CHECK_PARAM,
  BUSINESS_OVERVIEW_COLLECTION_PARAM,
} from "@/lib/constants/business";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

export default function BusinessAccuracyRoute() {
  const { t } = useTranslation("business");
  const [params, setParams] = useSearchParams();
  const setParam = (key: string, value: string | null) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  return (
    <BusinessReportPage view={BUSINESS_ACCURACY_VIEW} description={t("accuracy.description")}>
      <AccuracyReportView
        collectionGuid={params.get(BUSINESS_OVERVIEW_COLLECTION_PARAM)}
        checkGuid={params.get(BUSINESS_OVERVIEW_CHECK_PARAM)}
        onCollectionChange={(guid) => setParam(BUSINESS_OVERVIEW_COLLECTION_PARAM, guid)}
        onCheckChange={(guid) => setParam(BUSINESS_OVERVIEW_CHECK_PARAM, guid)}
      />
    </BusinessReportPage>
  );
}
