import { useBuildSetup } from "@/features/build/api/use-build-setup";
import { buildAllInOneDiagramModel } from "@/features/build/lib/all-in-one-diagram-model";
import { buildWiringDiagramModel } from "@/features/build/lib/wiring-diagram-model";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function useWiringDiagramModel() {
  const { t } = useTranslation("build");
  const { boardType, moduleCount, usingKit, usesAllInOneBoard } = useBuildSetup();
  return useMemo(
    () =>
      usesAllInOneBoard
        ? buildAllInOneDiagramModel({ moduleCount, t })
        : buildWiringDiagramModel({ boardType, moduleCount, usingKit, t }),
    [boardType, moduleCount, usingKit, usesAllInOneBoard, t],
  );
}
