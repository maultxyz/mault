import { resolveShortLinkBaseUrl, SHORT_LINK_DOMAIN_USES, shortLinkDomainName } from "@magic-vault/shared";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { SPACING } from "@/lib/constants/theme";
import type { ShortLinkDomainSettingsProps } from "@/lib/interfaces/admin-staff";

export function ShortLinkDomainSettings({ control, shortLinkBaseUrls, onRestoreDefaults }: ShortLinkDomainSettingsProps) {
  const { t } = useTranslation();
  const options = shortLinkBaseUrls.map((baseUrl) => ({ value: baseUrl, label: shortLinkDomainName(baseUrl) }));
  return (
    <SettingsSection
      title={t("admin.appSettings.shortLinkDomains.heading")}
      description={t("admin.appSettings.shortLinkDomains.description")}
    >
      {SHORT_LINK_DOMAIN_USES.map((use) => (
        <View key={use} style={{ gap: SPACING.sm }}>
          <AppText weight="medium">{t(`admin.appSettings.shortLinkDomains.uses.${use}.label`)}</AppText>
          <AppText size="xs" tone="secondary">
            {t(`admin.appSettings.shortLinkDomains.uses.${use}.description`)}
          </AppText>
          <Controller
            control={control}
            name={`shortLinkDomains.${use}`}
            render={({ field }) => (
              <SegmentedControl
                options={options}
                value={resolveShortLinkBaseUrl(shortLinkBaseUrls, field.value) ?? ""}
                onChange={field.onChange}
              />
            )}
          />
        </View>
      ))}
      <Button
        variant="ghost"
        icon="restore"
        label={t("admin.appSettings.restoreDefaults")}
        accessibilityLabel={t("admin.appSettings.restoreDefaultsFor", {
          section: t("admin.appSettings.shortLinkDomains.heading"),
        })}
        onPress={onRestoreDefaults}
      />
    </SettingsSection>
  );
}
