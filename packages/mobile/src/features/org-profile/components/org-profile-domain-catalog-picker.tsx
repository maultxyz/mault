import { useState } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SelectField } from "@/components/ui/select-field";
import { useOrgStorefrontCatalog } from "@/features/org-profile/api/use-org-storefront-catalog";
import { ORG_STOREFRONT_CATALOG_PROFILE_VALUE } from "@/lib/constants/org-profile";
import { SPACING } from "@/lib/constants/theme";
import type { OrgProfileDomainCatalogPickerProps } from "@/lib/interfaces/org-profile";

export function OrgProfileDomainCatalogPicker({ domains }: OrgProfileDomainCatalogPickerProps) {
  const { t } = useTranslation();
  const catalog = useOrgStorefrontCatalog(domains);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const hasChoices = domains.storefrontCatalogChoices.length > 0;
  const profileLabel = t("settings.orgProfile.domains.catalog.profileOption");

  return (
    <View style={{ gap: SPACING.sm }}>
      <Controller
        control={catalog.control}
        name="shopCatalogGuid"
        render={({ field }) => (
          <>
            <SelectField
              label={t("settings.orgProfile.domains.catalog.label")}
              value={
                domains.storefrontCatalogChoices.find((choice) => choice.guid === field.value)?.name ??
                profileLabel
              }
              placeholder={profileLabel}
              disabled={!domains.canEdit || !hasChoices || catalog.isSaving}
              onPress={() => setIsSheetOpen(true)}
            />
            <OptionSheet
              visible={isSheetOpen}
              title={t("settings.orgProfile.domains.catalog.label")}
              options={[
                { value: ORG_STOREFRONT_CATALOG_PROFILE_VALUE, label: profileLabel },
                ...domains.storefrontCatalogChoices.map((choice) => ({
                  value: choice.guid,
                  label: choice.name,
                })),
              ]}
              selected={[field.value || ORG_STOREFRONT_CATALOG_PROFILE_VALUE]}
              onSelect={(value) => {
                setIsSheetOpen(false);
                field.onChange(value === ORG_STOREFRONT_CATALOG_PROFILE_VALUE ? "" : value);
              }}
              onClose={() => setIsSheetOpen(false)}
            />
          </>
        )}
      />
      <AppText size="xs" tone="secondary">
        {hasChoices
          ? t("settings.orgProfile.domains.catalog.description")
          : t("settings.orgProfile.domains.catalog.noPublicCatalogs")}
      </AppText>
      {domains.canEdit && catalog.isDirty ? (
        <Button
          label={t("settings.orgProfile.domains.catalog.save")}
          loading={catalog.isSaving}
          onPress={catalog.save}
        />
      ) : null}
    </View>
  );
}
