import { Button } from "@/components/ui/button";
import { CALIBRATION_AID_HEADING_ID } from "@/lib/constants/calibration";
import type { CalibrationAidViewProps } from "@/lib/interfaces/calibration";
import { IconChevronLeft } from "@tabler/icons-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

export function CalibrationAidView({
  title,
  description,
  onClose,
  children,
}: CalibrationAidViewProps) {
  const { t } = useTranslation("calibration");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section
      aria-labelledby={CALIBRATION_AID_HEADING_ID}
      className="flex flex-1 flex-col gap-4"
    >
      <div className="flex flex-col gap-2 border-b pb-4">
        <Button variant="ghost" className="self-start" onClick={onClose}>
          <IconChevronLeft />
          {t("cameraSections.backToCameraSettings")}
        </Button>
        <div className="flex flex-col gap-0.5">
          <h1
            ref={headingRef}
            id={CALIBRATION_AID_HEADING_ID}
            tabIndex={-1}
            className="font-heading text-lg font-semibold outline-none"
          >
            {title}
          </h1>
          <p className="max-w-3xl text-sm text-foreground/70">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
