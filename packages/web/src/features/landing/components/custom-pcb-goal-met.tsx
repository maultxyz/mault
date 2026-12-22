import { CUSTOM_PCB_GROUP_BUY_GOAL_USD, MARKETING_CARD_CLASS } from "@/lib/constants/landing";
import { cn } from "@/lib/utils";
import { IconCircleCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function LandingCustomPcbGoalMet() {
  const { t, i18n } = useTranslation("landing");
  const goal = new Intl.NumberFormat(i18n.language, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(CUSTOM_PCB_GROUP_BUY_GOAL_USD);

  return (
    <div className={cn(MARKETING_CARD_CLASS, "w-full max-w-4xl gap-4 text-left md:flex-row md:items-center md:gap-6")}>
      <IconCircleCheck aria-hidden className="size-10 shrink-0 text-success-foreground" />
      <div className="flex flex-col gap-2">
        <p className="font-heading text-sm font-medium tracking-widest text-primary uppercase">
          {t("customPcbGoalMet.eyebrow")}
        </p>
        <h2 className="font-heading text-2xl font-semibold tracking-tight text-balance">
          {t("customPcbGoalMet.title")}
        </h2>
        <p className="text-sm/relaxed text-foreground/70">
          {t("customPcbGoalMet.description", { goal })}
        </p>
      </div>
    </div>
  );
}
