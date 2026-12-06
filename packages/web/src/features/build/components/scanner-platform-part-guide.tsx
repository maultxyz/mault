import { SCANNER_PLATFORM_PART_GUIDE_KEYS } from "@/lib/constants/build";
import { Trans, useTranslation } from "react-i18next";

export function ScannerPlatformPartGuide() {
  const { t } = useTranslation("build");

  return (
    <ul className="flex max-w-2xl list-disc flex-col gap-1.5 pl-5 text-sm/relaxed text-foreground/70">
      {SCANNER_PLATFORM_PART_GUIDE_KEYS.map((guideKey) => (
        <li key={guideKey}>
          <Trans
            t={t}
            i18nKey={`scannerPlatform.partGuide.${guideKey}`}
            components={{
              name: <strong className="font-medium text-foreground" />,
            }}
          />
        </li>
      ))}
    </ul>
  );
}
