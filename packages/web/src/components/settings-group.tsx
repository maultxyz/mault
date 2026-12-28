import { SettingsGroupCard } from "@/components/settings-group-card";
import type { SettingsGroupProps } from "@/lib/interfaces/settings-section";
import {
  ActiveSettingsGroupContext,
  SettingsSectionHeadingLevelContext,
} from "@/lib/settings-section-context";
import { Children, useContext } from "react";

export function SettingsGroup({ id, heading, children }: SettingsGroupProps) {
  const activeGroupId = useContext(ActiveSettingsGroupContext);
  if (Children.toArray(children).length === 0) return null;
  if (activeGroupId) {
    return (
      <div id={id} role="tabpanel" aria-label={heading} hidden={id !== activeGroupId}>
        <SettingsGroupCard>{children}</SettingsGroupCard>
      </div>
    );
  }
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="flex scroll-mt-2 flex-col gap-2 md:gap-1.5"
    >
      <h2
        id={`${id}-heading`}
        tabIndex={-1}
        className="px-1 pt-3 font-heading text-base font-semibold outline-none md:pt-2"
      >
        {heading}
      </h2>
      <SettingsSectionHeadingLevelContext value={3}>
        <SettingsGroupCard>{children}</SettingsGroupCard>
      </SettingsSectionHeadingLevelContext>
    </section>
  );
}
