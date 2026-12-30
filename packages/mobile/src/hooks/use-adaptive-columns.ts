import { useLayoutClass } from "@/hooks/use-layout-class";

export function useAdaptiveColumns(phoneColumns: number, targetTileWidth: number, availableWidth?: number): number {
  const { width, isRegularWidth } = useLayoutClass();
  if (!isRegularWidth) return phoneColumns;
  return Math.max(phoneColumns, Math.floor((availableWidth ?? width) / targetTileWidth));
}
