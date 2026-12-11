import { useBuildSetup } from "@/features/build/api/use-build-setup";
import { buildWiringDiagramModel } from "@/features/build/lib/wiring-diagram-model";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function useWiringDiagramModel() {
  const { t } = useTranslation("build");
  const { boardType, moduleCount, usingKit } = useBuildSetup();
  return useMemo(
    () => buildWiringDiagramModel({ boardType, moduleCount, usingKit, t }),
    [boardType, moduleCount, usingKit, t],
  );
}
