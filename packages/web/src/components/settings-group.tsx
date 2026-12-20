import { SettingsGroupCard } from "@/components/settings-group-card";
import type { SettingsGroupProps } from "@/lib/interfaces/settings-section";
import {
  SettingsSectionHeadingLevelContext,
  SettingsSectionLayoutContext,
} from "@/lib/settings-section-context";
import { SETTINGS_FLAT_ITEM_CLASS_NAME } from "@/lib/constants/settings";
import { cn } from "@/lib/utils";
import { Children, useContext } from "react";

export function SettingsGroup({ id, heading, children }: SettingsGroupProps) {
  const isFlat = useContext(SettingsSectionLayoutContext) === "flat";
  if (Children.toArray(children).length === 0) return null;
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn(
        "flex scroll-mt-2 flex-col",
        isFlat
          ? cn("gap-4 md:gap-3", SETTINGS_FLAT_ITEM_CLASS_NAME)
          : "gap-2 md:gap-1.5",
      )}
    >
      <h2
        id={`${id}-heading`}
        tabIndex={-1}
        className={cn(
          "font-heading text-base font-semibold outline-none",
          !isFlat && "px-1 pt-3 md:pt-2",
        )}
      >
        {heading}
      </h2>
      <SettingsSectionHeadingLevelContext value={3}>
        <SettingsGroupCard>{children}</SettingsGroupCard>
      </SettingsSectionHeadingLevelContext>
    </section>
  );
}
