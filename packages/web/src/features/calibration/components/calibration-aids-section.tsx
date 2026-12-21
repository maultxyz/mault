import { IconBadge } from "@/components/icon-badge";
import { SettingsSection } from "@/components/settings-section";
import {
  CALIBRATION_AID_ICONS,
  calibrationAidOpenerElementId,
} from "@/lib/constants/calibration";
import type { CalibrationAidsSectionProps } from "@/lib/interfaces/calibration";
import { IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CalibrationAidsSection({
  aids,
  onOpenAid,
}: CalibrationAidsSectionProps) {
  const { t } = useTranslation("calibration");
  if (aids.length === 0) return null;
  return (
    <SettingsSection
      heading={t("cameraSections.aids.heading")}
      description={t("cameraSections.aids.description")}
    >
      <ul className="grid gap-2 md:grid-cols-2">
        {aids.map((aid) => {
          const Icon = CALIBRATION_AID_ICONS[aid];
          return (
            <li key={aid}>
              <button
                type="button"
                id={calibrationAidOpenerElementId(aid)}
                onClick={() => onOpenAid(aid)}
                className="flex size-full items-center gap-3 rounded-lg bg-foreground/6 p-3 text-left outline-none transition-colors hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
              >
                <IconBadge aria-hidden="true">
                  <Icon />
                </IconBadge>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium">
                    {t(`cameraSections.aids.${aid}.title`)}
                  </span>
                  <span className="text-xs text-foreground/70">
                    {t(`cameraSections.aids.${aid}.description`)}
                  </span>
                </span>
                <IconChevronRight aria-hidden="true" className="shrink-0" />
              </button>
            </li>
          );
        })}
      </ul>
    </SettingsSection>
  );
}
