import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import type { OrderSortPassState } from "@/lib/interfaces/bins";
import {
  getOrderSortPass,
  nextOrderSortSiblingPath,
  orderSortSections,
} from "@magic-vault/shared";
import { useCallback } from "react";

export function useOrderSortPass(): OrderSortPassState {
  const { selectedSet, configs, effectiveMode, isModeDirty, setOrderSortConfig } =
    useBinConfigs();
  const isActive = !!selectedSet && effectiveMode.isOrderSortMode && !isModeDirty;
  const pass = isActive ? getOrderSortPass(selectedSet, configs) : null;

  const passForPath = useCallback(
    (path: number[]) =>
      selectedSet
        ? getOrderSortPass({ ...selectedSet, orderSortPath: path }, configs)
        : null,
    [selectedSet, configs],
  );
  const goToPath = useCallback(
    (path: number[]) =>
      setOrderSortConfig({ isOrderSortMode: true, orderSortPath: path }),
    [setOrderSortConfig],
  );
  const setConditions = useCallback(
    (conditions: string[]) =>
      setOrderSortConfig({ isOrderSortMode: true, orderSortConditions: conditions }),
    [setOrderSortConfig],
  );
  const importFile = useCallback(
    async (file: File) =>
      setOrderSortConfig({
        isOrderSortMode: true,
        csv: await file.text(),
        fileName: file.name,
      }),
    [setOrderSortConfig],
  );

  return {
    isActive,
    list: isActive ? (selectedSet?.orderSort ?? null) : null,
    sections: isActive ? orderSortSections(selectedSet) : [],
    conditions: selectedSet?.orderSortConditions ?? [],
    pass,
    nextSiblingPath: pass ? nextOrderSortSiblingPath(pass) : null,
    passForPath,
    goToPath,
    setConditions,
    importFile,
  };
}
