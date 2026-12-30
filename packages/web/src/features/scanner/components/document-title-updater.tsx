import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useCollectionCardsSummary } from "@/features/collections/api/use-collection-cards";
import { useScannerStateEnabled } from "@/lib/initial-load-context";
import { ALL_CARDS_QUERY } from "@/lib/constants/card-filters";
import { useCollections } from "@/features/collections/api/use-collections";
import { usePriceSource } from "@/hooks/use-price-source";
import { DOCUMENT_TITLE_CYCLE_MS as CYCLE_MS } from "@/lib/constants/timing";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { DOCUMENT_TITLE_BASE } from "@/lib/constants/scanner";
import { usePageHeading } from "@/lib/page-heading-store";

export function DocumentTitleUpdater() {
  const { t } = useTranslation("scanner");
  const { activeCollection } = useCollections();
  const { selectedSet } = useBinConfigs();
  const isScannerStateEnabled = useScannerStateEnabled();
  const { allStats: stats } = useCollectionCardsSummary(ALL_CARDS_QUERY, {
    isEnabled: isScannerStateEnabled,
  });
  const { format } = usePriceSource();
  const pageHeading = usePageHeading();

  const slides = useMemo(() => {
    const result: string[] = [];
    if (window.maultDesktop) return result;
    if (activeCollection) result.push(activeCollection.name);
    if (selectedSet)
      result.push(t("documentTitle.sorting", { setName: selectedSet.name }));
    if (stats || isScannerStateEnabled)
      result.push(
        stats
          ? t("documentTitle.cardsScanned", { count: stats.totalCount })
          : t("documentTitle.noCardsScanned"),
      );
    if (stats?.mostValuable) {
      result.push(
        t("documentTitle.mostValuable", {
          price: format(stats.mostValuable.price),
          name: stats.mostValuable.name,
        }),
      );
    }
    return result;
  }, [activeCollection, selectedSet, stats, isScannerStateEnabled, format, t]);

  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = setInterval(
      () => setIndex((i) => (i + 1) % slides.length),
      CYCLE_MS,
    );
    return () => clearInterval(interval);
  }, [slides.length]);

  useEffect(() => {
    const slide = slides[index % slides.length];
    document.title = [...new Set([pageHeading, slide, DOCUMENT_TITLE_BASE])]
      .filter(Boolean)
      .join(" - ");
  }, [slides, index, pageHeading]);

  useEffect(
    () => () => {
      document.title = DOCUMENT_TITLE_BASE;
    },
    [],
  );

  return null;
}
