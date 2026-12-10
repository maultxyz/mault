import * as Clipboard from "expo-clipboard";
import { useQuery } from "@tanstack/react-query";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, Linking, View } from "react-native";
import { ORG_CUSTOM_DOMAIN_MAX_LENGTH } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Pill } from "@/components/ui/pill";
import { TextField } from "@/components/ui/text-field";
import { orgDomainSettingsQueryOptions } from "@/features/org-profile/api/org-profile";
import { OrgProfileSubdomainEditor } from "@/features/org-profile/components/org-profile-subdomain-editor";
import { OrgProfileDomainCatalogPicker } from "@/features/org-profile/components/org-profile-domain-catalog-picker";
import { useOrgCustomDomain } from "@/features/org-profile/api/use-org-custom-domain";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { ORG_CUSTOM_DOMAIN_STATUS_PILL_TONES } from "@/lib/constants/org-profile";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useActiveOrg } from "@/hooks/use-org";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type {
  OrgProfileCustomDomainDetailsProps,
  OrgProfileDomainCopyRowProps,
  OrgProfileDomainsSectionProps,
  OrgProfileDomainUrlRowProps,
} from "@/lib/interfaces/org-profile";

function useCopyValue() {
  const { t } = useTranslation();
  return async (value: string) => {
    await Clipboard.setStringAsync(value);
    AccessibilityInfo.announceForAccessibility(t("settings.orgProfile.linkCopied"));
  };
}

function DomainUrlRow({ url }: OrgProfileDomainUrlRowProps) {
  const { t } = useTranslation();
  const copyValue = useCopyValue();
  return (
    <View style={{ gap: SPACING.sm }}>
      <AppText selectable size="sm" weight="medium">
        {url}
      </AppText>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
        <Button
          variant="secondary"
          icon="copy"
          label={t("settings.orgProfile.link.copy")}
          onPress={() => void copyValue(url)}
        />
        <Button
          variant="secondary"
          icon="external"
          label={t("settings.orgProfile.link.open")}
          accessibilityHint={t("settings.orgProfile.link.openHint")}
          onPress={() => void Linking.openURL(url)}
        />
      </View>
    </View>
  );
}

function DomainCopyRow({ label, value, copyLabel }: OrgProfileDomainCopyRowProps) {
  const copyValue = useCopyValue();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText size="xs" tone="secondary">
          {label}
        </AppText>
        <AppText selectable size="sm">
          {value}
        </AppText>
      </View>
      {copyLabel ? (
        <Button
          variant="ghost"
          icon="copy"
          iconOnly
          label={copyLabel}
          accessibilityLabel={copyLabel}
          onPress={() => void copyValue(value)}
        />
      ) : null}
    </View>
  );
}

function CustomDomainDetails({
  customDomain,
  canEdit,
  onCheck,
  isChecking,
  onRemove,
  isRemoving,
}: OrgProfileCustomDomainDetailsProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const isActive = customDomain.status === "active";

  const confirmRemove = () =>
    Alert.alert(
      t("settings.orgProfile.domains.custom.removeTitle"),
      t("settings.orgProfile.domains.custom.removeDescription", { hostname: customDomain.hostname }),
      [
        { text: t("settings.orgProfile.domains.custom.cancel"), style: "cancel" },
        {
          text: t("settings.orgProfile.domains.custom.remove"),
          style: "destructive",
          onPress: () => onRemove(customDomain.guid),
        },
      ],
    );

  return (
    <View style={{ gap: SPACING.sm }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.sm }}>
        <AppText selectable size="sm" weight="medium">
          {customDomain.hostname}
        </AppText>
        <Pill
          tone={ORG_CUSTOM_DOMAIN_STATUS_PILL_TONES[customDomain.status]}
          label={t(`settings.orgProfile.domains.custom.status.${customDomain.status}`)}
        />
      </View>
      <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
        {t(`settings.orgProfile.domains.custom.statusNote.${customDomain.status}`)}
      </AppText>
      {isActive ? (
        <DomainUrlRow url={customDomain.url} />
      ) : (
        <>
          {customDomain.isRootDomain ? (
            <Callout
              tone="info"
              title={t("settings.orgProfile.domains.custom.rootDomainNote", { hostname: customDomain.hostname })}
            />
          ) : null}
          <View style={{ gap: SPACING.sm, padding: SPACING.md, borderRadius: RADIUS.md, backgroundColor: colors.muted }}>
            <AppText size="sm">
              {t("settings.orgProfile.domains.custom.recordsIntro", { hostname: customDomain.hostname })}
            </AppText>
            {customDomain.dnsRecords.map((record) => (
              <View
                key={`${record.type}:${record.name}`}
                style={{ gap: SPACING.xs, padding: SPACING.sm, borderRadius: RADIUS.sm, backgroundColor: colors.card }}
              >
                <DomainCopyRow
                  label={t("settings.orgProfile.domains.custom.recordTypeColumn")}
                  value={record.type}
                />
                <DomainCopyRow
                  label={t("settings.orgProfile.domains.custom.recordHost")}
                  value={record.name}
                  copyLabel={t("settings.orgProfile.domains.custom.copyHost", { type: record.type })}
                />
                <DomainCopyRow
                  label={t("settings.orgProfile.domains.custom.recordTarget")}
                  value={record.value}
                  copyLabel={t("settings.orgProfile.domains.custom.copyTarget", { type: record.type })}
                />
              </View>
            ))}
          </View>
        </>
      )}
      {canEdit ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
          {!isActive ? (
            <Button
              variant="secondary"
              icon="refresh"
              label={t("settings.orgProfile.domains.custom.check")}
              loading={isChecking}
              onPress={() => onCheck(customDomain.guid)}
            />
          ) : null}
          <Button
            variant="secondary"
            icon="trash"
            label={t("settings.orgProfile.domains.custom.remove")}
            loading={isRemoving}
            onPress={confirmRemove}
          />
        </View>
      ) : null}
    </View>
  );
}

export function OrgProfileDomainsSection() {
  const org = useActiveOrg();
  const { data: domains } = useQuery(orgDomainSettingsQueryOptions(org?.id ?? null));
  if (!domains) return null;
  return <OrgProfileDomainsSettings domains={domains} />;
}

function OrgProfileDomainsSettings({ domains }: OrgProfileDomainsSectionProps) {
  const { t } = useTranslation();
  const canEdit = domains.canEdit;
  const customDomain = useOrgCustomDomain();
  const isProfileLive = !!domains.subdomainUrl;
  const isAtLimit = domains.customDomains.length >= domains.maxCustomDomains;

  return (
    <SettingsSection
      title={t("settings.orgProfile.domains.heading")}
      description={t("settings.orgProfile.domains.description")}
    >
        <>
          <View style={{ gap: SPACING.xs }}>
            <AppText size="sm" weight="medium" accessibilityRole="header">
              {t("settings.orgProfile.domains.subdomain.heading")}
            </AppText>
            {domains.subdomainUrl ? (
              <DomainUrlRow url={domains.subdomainUrl} />
            ) : (
              <AppText size="sm" tone="secondary">
                {t("settings.orgProfile.domains.subdomain.notPublished")}
              </AppText>
            )}
            <OrgProfileSubdomainEditor domains={domains} />
          </View>
          {(!domains.customDomainsPlanLocked || domains.storefrontCatalogChoices.length > 0) ? <OrgProfileDomainCatalogPicker domains={domains} /> : null}
          {domains.customDomainsAvailable ? (
            <View style={{ gap: SPACING.md }}>
              <AppText size="sm" weight="medium" accessibilityRole="header">
                {t("settings.orgProfile.domains.custom.heading")}
              </AppText>
              {domains.customDomains.map((connected) => (
                <CustomDomainDetails
                  key={connected.guid}
                  customDomain={connected}
                  canEdit={canEdit}
                  onCheck={customDomain.check}
                  isChecking={customDomain.checkingGuid === connected.guid}
                  onRemove={customDomain.remove}
                  isRemoving={customDomain.removingGuid === connected.guid}
                />
              ))}
              {domains.customDomainsPlanLocked ? (
                <Callout tone="info" title={t("settings.orgProfile.domains.planLocked")} />
              ) : isAtLimit ? null : (
                <View style={{ gap: SPACING.sm }}>
                  <Controller
                    control={customDomain.control}
                    name="hostname"
                    render={({ field, fieldState }) => (
                      <TextField
                        label={t("settings.orgProfile.domains.custom.label")}
                        placeholder={t("settings.orgProfile.domains.custom.placeholder")}
                        value={field.value}
                        onBlur={field.onBlur}
                        onChangeText={field.onChange}
                        autoCapitalize="none"
                        autoComplete="off"
                        autoCorrect={false}
                        keyboardType="url"
                        maxLength={ORG_CUSTOM_DOMAIN_MAX_LENGTH}
                        editable={canEdit && isProfileLive && !customDomain.isAdding}
                        returnKeyType="done"
                        onSubmitEditing={customDomain.add}
                        error={translateFormErrorMessage(t, fieldState.error?.message)}
                      />
                    )}
                  />
                  <AppText size="xs" tone="secondary">
                    {isProfileLive
                      ? t("settings.orgProfile.domains.custom.description")
                      : t("settings.orgProfile.domains.custom.publishFirst")}
                  </AppText>
                  <Button
                    icon="plus"
                    label={t("settings.orgProfile.domains.custom.add")}
                    loading={customDomain.isAdding}
                    disabled={!canEdit || !isProfileLive}
                    onPress={customDomain.add}
                  />
                </View>
              )}
            </View>
          ) : null}
        </>
    </SettingsSection>
  );
}
