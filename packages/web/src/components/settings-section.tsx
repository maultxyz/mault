import type {
  SettingsSectionProps,
  SettingsSectionsProps,
} from "@/lib/interfaces/settings-section";
import {
  SettingsSectionHeadingLevelContext,
  SettingsSectionLayoutContext,
} from "@/lib/settings-section-context";
import {
  SETTINGS_FLAT_ITEM_CLASS_NAME,
  SETTINGS_FLAT_STACK_CLASS_NAME,
  SETTINGS_GROUPED_ITEM_CLASS_NAME,
} from "@/lib/constants/settings";
import { useSettingsSearchTarget } from "@/hooks/use-settings-search-target";
import { cn } from "@/lib/utils";
import { useContext } from "react";

export function SettingsSections({ children }: SettingsSectionsProps) {
  const layout = useContext(SettingsSectionLayoutContext);
  if (layout === "grouped") {
    return (
      <div className={cn("flex flex-col gap-4 md:gap-2.5", SETTINGS_GROUPED_ITEM_CLASS_NAME)}>{children}</div>
    );
  }
  if (layout === "flat") {
    return (
      <div className={cn(SETTINGS_FLAT_STACK_CLASS_NAME, SETTINGS_FLAT_ITEM_CLASS_NAME)}>
        {children}
      </div>
    );
  }
  return (
    <SettingsSectionLayoutContext value="card">
      <div className="flex flex-col gap-4 md:gap-2">{children}</div>
    </SettingsSectionLayoutContext>
  );
}

export function SettingsSection({
  heading,
  description,
  badge,
  action,
  dataTour,
  className,
  children,
}: SettingsSectionProps) {
  const layout = useContext(SettingsSectionLayoutContext);
  const Heading = useContext(SettingsSectionHeadingLevelContext) === 3 ? "h3" : "h2";

  const sectionRef = useSettingsSearchTarget<HTMLElement>(heading);

  const title = (
    <div className="flex flex-wrap items-center gap-2">
      <Heading
        className="font-heading text-sm font-semibold"
      >
        {heading}
      </Heading>
      {badge}
    </div>
  );
  const text = description && (
    <p className="text-sm text-foreground/70">{description}</p>
  );

  return (
    <section
      ref={sectionRef}
      data-tour={dataTour}
      className={cn(
        "flex scroll-mt-32 flex-col gap-4 outline-offset-4 outline-ring focus:outline-2 md:gap-2",
        layout === "flat" && cn("md:gap-3", SETTINGS_FLAT_ITEM_CLASS_NAME),
        layout === "grouped" && SETTINGS_GROUPED_ITEM_CLASS_NAME,
        layout === "card" && "rounded-card border bg-card p-5 md:p-2.5",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {title}
          {text}
        </div>
        {action && (
          <div className="flex shrink-0 flex-wrap items-center gap-2 max-md:has-[[role=tablist]]:w-full">
            {action}
          </div>
        )}
      </div>
      {layout === "flat" && children ? (
        <div className="flex min-w-0 flex-col gap-4 md:gap-3">{children}</div>
      ) : (
        children
      )}
    </section>
  );
}
