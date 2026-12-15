import type { SettingsGroupCardProps } from "@/lib/interfaces/settings-section";
import { SettingsSectionLayoutContext } from "@/lib/settings-section-context";

export function SettingsGroupCard({ children }: SettingsGroupCardProps) {
  return (
    <div className="flex flex-col gap-4 rounded-card bg-card p-5 md:gap-2.5 md:p-2.5">
      <SettingsSectionLayoutContext value="grouped">{children}</SettingsSectionLayoutContext>
    </div>
  );
}
