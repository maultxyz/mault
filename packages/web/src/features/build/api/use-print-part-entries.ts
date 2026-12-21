import { useBuildSetup } from "@/features/build/api/use-build-setup";
import {
  isBreakoutBoardBuild,
  printBreakoutHeight,
  printPartEntries,
} from "@/features/build/lib/print-parts";
import { useMemo } from "react";

export function usePrintPartEntries() {
  const { moduleCount, boardType, mountType, feederType } = useBuildSetup();
  const usesAutoFeeder = feederType === "autoFeeder";
  const breakoutHeight = usesAutoFeeder
    ? null
    : printBreakoutHeight(moduleCount, boardType, mountType);
  const isBreakoutBoard =
    !usesAutoFeeder && isBreakoutBoardBuild(boardType, mountType);
  const entries = useMemo(
    () =>
      printPartEntries(
        moduleCount,
        breakoutHeight,
        isBreakoutBoard,
        usesAutoFeeder,
      ),
    [moduleCount, breakoutHeight, isBreakoutBoard, usesAutoFeeder],
  );
  return { moduleCount, breakoutHeight, isBreakoutBoard, usesAutoFeeder, entries };
}
