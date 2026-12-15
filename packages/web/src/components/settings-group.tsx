import { SettingsGroupCard } from "@/components/settings-group-card";
import type { SettingsGroupProps } from "@/lib/interfaces/settings-section";
import { SettingsSectionHeadingLevelContext } from "@/lib/settings-section-context";
import { Children } from "react";

export function SettingsGroup({ id, heading, children }: SettingsGroupProps) {
  if (Children.toArray(children).length === 0) return null;
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="flex scroll-mt-2 flex-col gap-2 md:gap-1.5">
      <h2
        id={`${id}-heading`}
        tabIndex={-1}
        className="font-heading px-1 pt-3 text-base font-semibold outline-none md:pt-2"
      >
        {heading}
      </h2>
      <SettingsSectionHeadingLevelContext value={3}>
        <SettingsGroupCard>{children}</SettingsGroupCard>
      </SettingsSectionHeadingLevelContext>
    </section>
  );
}
