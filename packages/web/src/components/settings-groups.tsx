import { SettingsHeaderTabs } from "@/components/settings-header-tabs";
import { SettingsJumpList } from "@/components/settings-jump-list";
import { SettingsSections } from "@/components/settings-section";
import { useRevealInvalidSettingsGroup } from "@/hooks/use-reveal-invalid-settings-group";
import { useSettingsTab } from "@/hooks/use-settings-tab";
import type { SettingsGroupsProps } from "@/lib/interfaces/settings-section";
import {
  ActiveSettingsGroupContext,
  SettingsTabSlotContext,
} from "@/lib/settings-section-context";
import { useContext, useRef } from "react";
import { useTranslation } from "react-i18next";

export function SettingsGroups({ items, children }: SettingsGroupsProps) {
  const { t } = useTranslation("settings");
  const usesTabs = useContext(SettingsTabSlotContext) !== undefined;
  const [activeId, setActiveId] = useSettingsTab(items.map((item) => item.id));
  const containerRef = useRef<HTMLDivElement>(null);
  useRevealInvalidSettingsGroup(containerRef, setActiveId);

  if (!usesTabs) {
    return (
      <SettingsSections>
        <SettingsJumpList items={items} />
        {children}
      </SettingsSections>
    );
  }

  return (
    <ActiveSettingsGroupContext value={activeId}>
      <SettingsHeaderTabs
        label={t("jumpList.label")}
        items={items.map((item) => ({ key: item.id, label: item.label }))}
        value={activeId}
        onChange={setActiveId}
      />
      <div ref={containerRef}>{children}</div>
    </ActiveSettingsGroupContext>
  );
}
