import { ViewTabs } from "@/components/view-tabs";
import type { ViewTabsProps } from "@/lib/interfaces/nav";
import { SettingsTabSlotContext } from "@/lib/settings-section-context";
import { useContext } from "react";
import { createPortal } from "react-dom";

export function SettingsHeaderTabs<T extends string>(props: ViewTabsProps<T>) {
  const slot = useContext(SettingsTabSlotContext);
  if (slot === undefined) return <ViewTabs {...props} />;
  return slot && createPortal(<ViewTabs {...props} className="border-b-0" />, slot);
}
