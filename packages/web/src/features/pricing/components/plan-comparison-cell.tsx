import type { PlanComparisonCellProps } from "@/lib/interfaces/plan-pricing";
import { Skeleton } from "@/components/ui/skeleton";
import { IconCheck, IconMinus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PlanComparisonCell({ value }: PlanComparisonCellProps) {
  const { t, i18n } = useTranslation("pricing");
  if (value === "loading") return <Skeleton className="my-0.5 h-4 w-6" />;
  if (value === "unlimited") return t("comparison.cells.unlimited");
  if (typeof value === "number") return value.toLocaleString(i18n.language);
  return value ? (
    <>
      <IconCheck size={18} className="text-primary" aria-hidden />
      <span className="sr-only">{t("comparison.cells.included")}</span>
    </>
  ) : (
    <>
      <IconMinus size={18} className="text-foreground/70" aria-hidden />
      <span className="sr-only">{t("comparison.cells.notIncluded")}</span>
    </>
  );
}
