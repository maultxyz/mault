import { LandingAnnouncement } from "@/features/landing/components/landing-announcement";
import { MOBILE_APP_PATH } from "@/lib/constants/mobile-app";
import { IconDeviceMobile } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LandingMobileAppAnnouncement() {
  const { t } = useTranslation("landing");

  return (
    <LandingAnnouncement icon={IconDeviceMobile} title={t("mobileAppAnnouncement.title")}>
      {t("mobileAppAnnouncement.description")}{" "}
      <Link to={MOBILE_APP_PATH} className="font-medium text-primary underline underline-offset-4">
        {t("mobileAppAnnouncement.link")}
      </Link>
    </LandingAnnouncement>
  );
}
