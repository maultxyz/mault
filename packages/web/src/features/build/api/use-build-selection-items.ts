import { useBuildSetup } from "@/features/build/api/use-build-setup";
import { BOARD_INFO } from "@/lib/constants/build";
import { useTranslation } from "react-i18next";

export function useBuildSelectionItems(): string[] {
  const { t } = useTranslation("build");
  const { moduleCount, boardType, mountType, usingKit, usesAllInOneBoard, feederType } =
    useBuildSetup();

  return [
    usingKit ? t("setup.summary.kit") : t("setup.summary.diy"),
    BOARD_INFO[boardType].shortName,
    ...(boardType === "esp32" ? [t(`setup.summary.${usesAllInOneBoard ? "allInOne" : mountType}`)] : []),
    t("setup.summary.modules", { count: moduleCount }),
    ...(feederType === "autoFeeder" ? [t("setup.summary.autoFeeder")] : []),
  ];
}
