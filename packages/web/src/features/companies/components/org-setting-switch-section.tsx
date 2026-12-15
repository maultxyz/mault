import { ManagersOnlyNote } from "@/components/managers-only-note";
import { SettingsSection } from "@/components/settings-section";
import { Switch } from "@/components/ui/switch";
import type { OrgSettingSwitchSectionProps } from "@/lib/interfaces/settings";
import { Controller } from "react-hook-form";

export function OrgSettingSwitchSection({
  draft,
  name,
  heading,
  description,
  toggleLabel,
  isManagersOnly = false,
}: OrgSettingSwitchSectionProps) {
  const isLocked = isManagersOnly && !draft.canManageOrgSettings;
  return (
    <SettingsSection heading={heading} description={description}>
      {isManagersOnly && !draft.isLoading && isLocked && <ManagersOnlyNote />}
      <label className="flex items-center justify-between gap-3">
        <span className="text-sm">{toggleLabel}</span>
        <Controller
          control={draft.control}
          name={name}
          render={({ field }) => (
            <Switch
              aria-label={toggleLabel}
              checked={field.value}
              disabled={draft.isLoading || draft.isSaving || isLocked}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </label>
    </SettingsSection>
  );
}
