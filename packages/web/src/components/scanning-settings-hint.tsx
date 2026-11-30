import { SETTINGS_PATHS } from "@/lib/constants/settings";
import type { ScanningSettingsHintProps } from "@/lib/interfaces/settings";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function ScanningSettingsHint({ onNavigate }: ScanningSettingsHintProps) {
  const { t } = useTranslation();
  return (
    <p className="text-xs text-foreground/70">
      {t("scanningSettingsHint.text")}{" "}
      <Link
        to={SETTINGS_PATHS.scanning}
        className="underline underline-offset-2"
        onClick={onNavigate}
      >
        {t("scanningSettingsHint.link")}
      </Link>
    </p>
  );
}
