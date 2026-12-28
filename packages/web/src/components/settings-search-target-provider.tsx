import type {
  SettingsSearchLocationState,
  SettingsSearchTargetProviderProps,
} from "@/lib/interfaces/settings-search";
import { SettingsSearchTargetContext } from "@/lib/settings-section-context";
import { useMemo, useRef } from "react";
import { useLocation } from "react-router-dom";

export function SettingsSearchTargetProvider({ children }: SettingsSearchTargetProviderProps) {
  const { key, state } = useLocation();
  const claimedKeyRef = useRef<string | null>(null);
  const heading = (state as SettingsSearchLocationState | null)?.settingsSearchHeading ?? null;
  const target = useMemo(
    () => ({
      heading,
      claim: () => {
        if (claimedKeyRef.current === key) return false;
        claimedKeyRef.current = key;
        return true;
      },
    }),
    [heading, key],
  );
  return <SettingsSearchTargetContext value={target}>{children}</SettingsSearchTargetContext>;
}
