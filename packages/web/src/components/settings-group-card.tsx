import type { SettingsGroupCardProps } from "@/lib/interfaces/settings-section";
import { SettingsSectionLayoutContext } from "@/lib/settings-section-context";
import { SETTINGS_FLAT_STACK_CLASS_NAME } from "@/lib/constants/settings";
import { useContext } from "react";

export function SettingsGroupCard({ children }: SettingsGroupCardProps) {
  const isFlat = useContext(SettingsSectionLayoutContext) === "flat";
  if (isFlat) {
    return <div className={SETTINGS_FLAT_STACK_CLASS_NAME}>{children}</div>;
  }
  return (
    <div className="flex flex-col gap-4 rounded-card border bg-card p-5 md:gap-2.5 md:p-2.5">
      <SettingsSectionLayoutContext value="grouped">{children}</SettingsSectionLayoutContext>
    </div>
  );
}
