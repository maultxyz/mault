import { LandingAnnouncement } from "@/features/landing/components/landing-announcement";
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
    <LandingAnnouncement icon={IconCpu} title={t("customPcbGoalMet.title")}>
      {t("customPcbGoalMet.description", { goal })}
    </LandingAnnouncement>
  );
}
