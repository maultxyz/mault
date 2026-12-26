import { CUSTOM_PCB_GROUP_BUY_GOAL_USD } from "@/lib/constants/landing";
import { IconCpu } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function LandingCustomPcbGoalMet() {
  const { t, i18n } = useTranslation("landing");
  const goal = new Intl.NumberFormat(i18n.language, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(CUSTOM_PCB_GROUP_BUY_GOAL_USD);

  return (
    <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/8 px-4 py-3 text-base/relaxed md:items-center">
      <IconCpu aria-hidden className="mt-0.5 size-5 shrink-0 text-primary md:mt-0" />
      <div className="flex flex-col gap-x-3 lg:flex-row">
        <h2 className="shrink-0 font-semibold">{t("customPcbGoalMet.title")}</h2>
        <p className="text-foreground/75">{t("customPcbGoalMet.description", { goal })}</p>
      </div>
    </div>
  );
}
