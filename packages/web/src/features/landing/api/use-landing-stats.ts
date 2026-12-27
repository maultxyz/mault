import { usePublicGames } from "@/features/landing/api/use-public-games";
import { usePublicMetrics } from "@/features/landing/api/use-public-metrics";
import { MISSING_LANDING_STAT_TEXT, SORTER_BIN_COUNT_TEXT, SORTER_CARDS_PER_HOUR } from "@/lib/constants/landing";
import { useTranslation } from "react-i18next";

export function useLandingStats() {
  const { i18n } = useTranslation();
  const games = usePublicGames();
  const metrics = usePublicMetrics();

  const formatCount = (count: number | undefined) =>
    count == null ? MISSING_LANDING_STAT_TEXT : count.toLocaleString(i18n.language);
  const communityStats = [
    { key: "totalScanned", value: formatCount(metrics?.totalScanned) },
    {
      key: "totalCardValue",
      value:
        metrics?.totalCardValueCurrency == null ||
        metrics.totalCardValue == null
          ? MISSING_LANDING_STAT_TEXT
          : new Intl.NumberFormat(i18n.language, {
              style: "currency",
              currency: metrics.totalCardValueCurrency,
              maximumFractionDigits: 0,
            }).format(metrics.totalCardValue),
    },
    { key: "calibratedDevices", value: formatCount(metrics?.calibratedDevices) },
    { key: "users", value: formatCount(metrics?.users) },
  ] as const;

  const platformStats = [
    { key: "bins", value: SORTER_BIN_COUNT_TEXT },
    { key: "cardsPerHour", value: formatCount(SORTER_CARDS_PER_HOUR) },
    { key: "games", value: games === null ? MISSING_LANDING_STAT_TEXT : String(games.length) },
  ] as const;

  return { communityStats, platformStats };
}
