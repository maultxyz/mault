import { CompactPrice } from "@/components/compact-value";
import { StatGroup } from "@/components/stat-group";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { INTAKE_OFFER_FIGURES_GRID_CLASS } from "@/lib/constants/business";
import type { IntakeOfferFiguresProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function IntakeOfferFigures({ lot, isLive }: IntakeOfferFiguresProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const money = (value: number | null) => (value == null ? null : <CompactPrice value={value} />);
  const tiles = [
    ...(isMobile && lot.sourceType === "vendor"
      ? []
      : [{ key: "cards", tone: "cards" as const, label: t("intake.stats.cards"), value: lot.cardCount }]),
    { key: "market", tone: "value" as const, label: t("intake.stats.market"), value: money(lot.marketTotal) },
    ...(lot.sourceType !== "opened"
      ? [{ key: "cash", tone: "activity" as const, label: t("intake.stats.cash"), value: money(lot.cashOffer) }]
      : []),
    ...(lot.sourceType === "customer"
      ? [{ key: "credit", tone: "activity" as const, label: t("intake.stats.credit"), value: money(lot.creditOffer) }]
      : []),
  ];
  return (
    <div aria-live={isLive ? "polite" : undefined}>
      <StatGroup
        heading={t(isLive ? "intake.liveOffer" : "intake.offer")}
        live={isLive ? true : undefined}
        dataTour="intake-stats"
        gridClassName={INTAKE_OFFER_FIGURES_GRID_CLASS[lot.sourceType]}
        tiles={tiles}
      />
    </div>
  );
}
