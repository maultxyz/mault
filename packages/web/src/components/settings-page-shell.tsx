import { PageHeader } from "@/components/page-header";
import { SettingsSearch } from "@/components/settings-search";
import { SettingsSearchTargetProvider } from "@/components/settings-search-target-provider";
import { useElementHeight } from "@/hooks/use-element-height";
import { SETTINGS_HEADER_HEIGHT_CSS_VARIABLE } from "@/lib/constants/settings";
import type { SettingsPageShellProps } from "@/lib/interfaces/settings-section";
import {
  SettingsSectionLayoutContext,
  SettingsTabSlotContext,
} from "@/lib/settings-section-context";
import { useState, type CSSProperties } from "react";

export function SettingsPageShell({
  title,
  description,
  backTo,
  backLabel,
  searchScope,
  children,
}: SettingsPageShellProps) {
  const [tabSlot, setTabSlot] = useState<HTMLElement | null>(null);
  const [headerElement, setHeaderElement] = useState<HTMLDivElement | null>(null);
  const headerHeight = useElementHeight(headerElement);
  return (
    <div
      className="min-h-0 flex-1 overflow-y-auto"
      style={{ [SETTINGS_HEADER_HEIGHT_CSS_VARIABLE]: `${headerHeight}px` } as CSSProperties}
    >
      <PageHeader
        ref={setHeaderElement}
        title={title}
        description={description}
        backTo={backTo}
        backLabel={backLabel}
        actions={<SettingsSearch scope={searchScope} />}
        tabs={<div ref={setTabSlot} className="empty:h-0.5" />}
      />
      <SettingsTabSlotContext value={tabSlot}>
        <SettingsSectionLayoutContext value="flat">
          <div className="@container mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 pt-4 pb-8">
            <SettingsSearchTargetProvider>{children}</SettingsSearchTargetProvider>
          </div>
        </SettingsSectionLayoutContext>
      </SettingsTabSlotContext>
    </div>
  );
}
