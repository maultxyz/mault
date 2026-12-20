import { DeviceSettingBadge } from "@/components/device-setting-badge";
import { LanguageSwitcher } from "@/components/language-switcher";
import { PrimaryColorPicker } from "@/components/primary-color-picker";
import { ScannerLayoutToggle } from "@/components/scanner-layout-toggle";
import { SettingsSection } from "@/components/settings-section";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { OrgSettingsDraftSectionProps } from "@/lib/interfaces/settings";
import { ORG_THEME_COLORS } from "@magic-vault/shared";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function AppearanceSettingSections({ draft }: OrgSettingsDraftSectionProps) {
  const { t } = useTranslation("settings");
  const isMobile = useIsMobile();

  return (
    <>
      <SettingsSection heading={t("appearance.heading")} description={t("appearance.description")}>
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium">{t("appearance.primaryColor")}</p>
          {draft.isLoading ? (
            <SkeletonStatus className="flex flex-wrap gap-2">
              {ORG_THEME_COLORS.map((color) => (
                <Skeleton key={color.name} className="size-7 shrink-0 rounded-md" />
              ))}
            </SkeletonStatus>
          ) : (
            <Controller
              control={draft.control}
              name="primaryColor"
              render={({ field }) => (
                <PrimaryColorPicker
                  value={field.value}
                  savedValue={draft.savedPrimaryColor}
                  onChange={field.onChange}
                />
              )}
            />
          )}
        </div>
        {!isMobile && (
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium">{t("appearance.scannerLayout")}</p>
            {draft.isLoading ? (
              <div className="flex gap-2">
                <Skeleton className="h-24 w-36 rounded-lg" />
                <Skeleton className="h-24 w-36 rounded-lg" />
              </div>
            ) : (
              <Controller
                control={draft.control}
                name="scannerLayout"
                render={({ field }) => (
                  <ScannerLayoutToggle value={field.value} onChange={field.onChange} />
                )}
              />
            )}
          </div>
        )}
      </SettingsSection>
      <SettingsSection heading={t("appearance.language")} badge={<DeviceSettingBadge />}>
        <LanguageSwitcher />
      </SettingsSection>
    </>
  );
}
