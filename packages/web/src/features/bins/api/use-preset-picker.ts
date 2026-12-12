import { useState } from "react";
import { useMatch } from "react-router-dom";
import { useActivePresetWorkflow } from "@/features/bins/api/use-active-preset-workflow";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { usePresetWorkflows } from "@/features/bins/api/use-preset-workflows";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useIsSorterConnected } from "@/features/scanner/api/use-is-sorter-connected";
import { SORTING_PASSES_FLAG } from "@/lib/constants/bins";
import { MOBILE_SCAN_PATH } from "@/lib/constants/nav";
import { SCANNER_PATH } from "@/lib/constants/scanner";
import type {
  PendingPresetSwitch,
  PresetPickerItem,
} from "@/lib/interfaces/bins";

export function usePresetPicker() {
  const { sets, selectedSet, activateSet, isActivating, configs } =
    useBinConfigs();
  const { workflows, start, isEntering } = usePresetWorkflows();
  const active = useActivePresetWorkflow();
  const usesPasses = useFeatureFlag(SORTING_PASSES_FLAG);
  const isSorterConnected = useIsSorterConnected();
  const { countCardsInBin } = useScannedCards();
  const isOnDesktopScanner = !!useMatch({ path: SCANNER_PATH, end: true });
  const isOnMobileScanner = !!useMatch({ path: MOBILE_SCAN_PATH, end: true });
  const [pendingSwitch, setPendingSwitch] =
    useState<PendingPresetSwitch | null>(null);
  const passPresetGuids = new Set(
    usesPasses
      ? workflows.flatMap((workflow) =>
          workflow.steps.map((step) => step.presetGuid),
        )
      : [],
  );
  const items: PresetPickerItem[] = [
    ...sets
      .filter((preset) => !passPresetGuids.has(preset.guid))
      .map((preset) => ({
      kind: "preset" as const,
      guid: preset.guid,
      name: preset.name,
      preset,
    })),
    ...workflows.map((workflow) => ({
      kind: "workflow" as const,
      guid: workflow.guid,
      name: workflow.name,
      workflow,
    })),
  ];

  const changesSorting = (item: PresetPickerItem) =>
    item.kind === "workflow"
      ? item.guid !== active.workflow?.guid
      : !!active.workflow || item.guid !== selectedSet?.guid;
  const switchTo = (item: PresetPickerItem) => {
    if (item.kind === "workflow") void start(item.workflow);
    else void activateSet(item.guid);
  };
  const binsHoldingCards = () =>
    (isOnDesktopScanner || isOnMobileScanner) && isSorterConnected
      ? configs
          .map((bin) => ({
            binNumber: bin.binNumber,
            count: countCardsInBin(bin.binNumber),
          }))
          .filter((bin) => bin.count > 0)
      : [];

  return {
    items,
    activeLabel: active.workflow ? active.label : (selectedSet?.name ?? null),
    isChoosing: isActivating || isEntering,
    isSelected: (item: PresetPickerItem) =>
      item.kind === "workflow"
        ? item.guid === active.workflow?.guid
        : !active.workflow && item.guid === selectedSet?.guid,
    choose: (item: PresetPickerItem): boolean => {
      if (!changesSorting(item)) return false;
      const bins = binsHoldingCards();
      if (bins.length > 0) {
        setPendingSwitch({ item, bins });
        return true;
      }
      switchTo(item);
      return false;
    },
    pendingSwitch,
    confirmSwitch: () => {
      if (pendingSwitch) switchTo(pendingSwitch.item);
      setPendingSwitch(null);
    },
    cancelSwitch: () => setPendingSwitch(null),
  };
}
