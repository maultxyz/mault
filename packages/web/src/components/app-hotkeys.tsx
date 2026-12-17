import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useConnectedStations } from "@/features/scanner/api/use-connected-stations";
import { useNextSorterNeedingAttention } from "@/features/scanner/api/use-next-sorter-needing-attention";
import { useStations } from "@/features/scanner/api/use-stations";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useRole } from "@/hooks/use-role";
import {
  HOTKEY_ROUTES,
  HOTKEY_SEARCH_ATTRIBUTE,
} from "@/lib/constants/hotkeys";
import { focusHotkeySearch } from "@/lib/hotkeys";
import { openGlobalSearch } from "@/lib/global-search-store";
import { toast } from "@/lib/toast";
import { useNavigate } from "react-router-dom";

export function AppHotkeys() {
  const navigate = useNavigate();
  const { isStaff } = useRole();
  const go = (route: string) => () => navigate(route);
  const { goToNextSorterNeedingAttention } = useNextSorterNeedingAttention();
  const canSwitchSorters = useFeatureFlag("sorterConnectFlow");
  const { setActiveStation } = useStations();
  const connectedStations = useConnectedStations();
  const goSorter = (index: number) => {
    const station = connectedStations[index];
    if (!canSwitchSorters || !station) return undefined;
    return () => setActiveStation(station.id);
  };

  useHotkeys({
    focusSearch: () => {
      if (!focusHotkeySearch(`[${HOTKEY_SEARCH_ATTRIBUTE}]`)) openGlobalSearch();
    },
    dismissToasts: () => toast.dismiss(),
    goScanner: go(HOTKEY_ROUTES.goScanner),
    goCollections: go(HOTKEY_ROUTES.goCollections),
    goSortingRules: go(HOTKEY_ROUTES.goSortingRules),
    goStorage: go(HOTKEY_ROUTES.goStorage),
    goCalibrate: go(HOTKEY_ROUTES.goCalibrate),
    goSettings: go(HOTKEY_ROUTES.goSettings),
    goAdmin: isStaff ? go(HOTKEY_ROUTES.goAdmin) : undefined,
    goNextSorterNeedingAttention: goToNextSorterNeedingAttention,
    goSorter1: goSorter(0),
    goSorter2: goSorter(1),
    goSorter3: goSorter(2),
  });

  return null;
}
