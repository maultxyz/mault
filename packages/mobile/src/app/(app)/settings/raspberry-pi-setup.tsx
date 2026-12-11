import { zodResolver } from "@hookform/resolvers/zod";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Linking, View } from "react-native";
import {
  formatPiSetupCode,
  PI_SETUP_CONFIG_FILE_NAME,
  PI_SETUP_DEFAULT_WIFI_COUNTRY,
  PI_SETUP_HOTSPOT_SSID_PREFIX,
  piHostSetupFormSchema,
  piHostsAddedSince,
  piSetupImageUrl,
  RASPBERRY_PI_IMAGER_URL,
  type PiHostSetupFormInput,
  type PiHostSetupFormValues,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { Surface } from "@/components/ui/surface";
import { TextField } from "@/components/ui/text-field";
import { useRaspberryPis } from "@/features/raspberry-pis/api/use-raspberry-pis";
import { sharePiSetupFile } from "@/features/raspberry-pis/lib/share-pi-setup-file";
import { useTheme } from "@/hooks/use-theme";
import { API_BASE } from "@/lib/constants/config";
import { SPACING } from "@/lib/constants/theme";
import { formatShortDate } from "@/lib/dates";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { RaspberryPiSetupResult } from "@/lib/interfaces/raspberry-pis";

function deviceWifiCountry(): string {
  const region = new Intl.Locale(Intl.DateTimeFormat().resolvedOptions().locale).maximize().region;
  return region && /^[A-Z]{2}$/.test(region) ? region : PI_SETUP_DEFAULT_WIFI_COUNTRY;
}

export default function SetupRaspberryPiScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const { query, createSetupCode } = useRaspberryPis();
  const hosts = query.data?.hosts ?? [];
  const [result, setResult] = useState<RaspberryPiSetupResult | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const form = useForm<PiHostSetupFormInput, unknown, PiHostSetupFormValues>({
    resolver: zodResolver(piHostSetupFormSchema),
    defaultValues: { name: "", wifiName: "", wifiPassword: "", wifiCountry: deviceWifiCountry() },
  });
  const linkedHostGuid = result ? piHostsAddedSince(hosts, result.knownHostGuids)[0] : undefined;
  const linkedHost = hosts.find((host) => host.guid === linkedHostGuid) ?? null;

  const submit = form.handleSubmit((values) =>
    createSetupCode.mutate(values.name, {
      onSuccess: (created) =>
        setResult({
          configFile: {
            setupCode: created.code,
            wifiName: values.wifiName,
            wifiPassword: values.wifiPassword,
            wifiCountry: values.wifiCountry,
          },
          expiresAt: created.expiresAt,
          knownHostGuids: new Set(hosts.map((host) => host.guid)),
        }),
    }),
  );

  const copyCode = async (code: string) => {
    try {
      await Clipboard.setStringAsync(code);
      setCopyFailed(false);
      AccessibilityInfo.announceForAccessibility(t("settings.raspberryPis.setup.codeCopied"));
    } catch {
      setCopyFailed(true);
    }
  };

  if (result) {
    const code = formatPiSetupCode(result.configFile.setupCode);
    return (
      <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
        <PageHeader title={t("settings.raspberryPis.setup.title")} />
        <PinnedActionsLayout
          actions={
            <Button
              size="lg"
              variant={linkedHost ? "primary" : "secondary"}
              label={t("settings.raspberryPis.setup.done")}
              onPress={() => router.back()}
            />
          }
        >
          <AppText size="sm">{`1. ${t("settings.raspberryPis.setup.stepImage")}`}</AppText>
          <Button
            variant="secondary"
            icon="download"
            label={t("settings.raspberryPis.setup.downloadImage")}
            onPress={() => void Linking.openURL(piSetupImageUrl(new URL(API_BASE).hostname))}
          />
          <Button
            variant="ghost"
            icon="external"
            label={t("settings.raspberryPis.setup.getImager")}
            onPress={() => void Linking.openURL(RASPBERRY_PI_IMAGER_URL)}
          />
          <AppText size="sm">
            {`2. ${t("settings.raspberryPis.setup.stepFile", { fileName: PI_SETUP_CONFIG_FILE_NAME })}`}
          </AppText>
          <Button
            variant="secondary"
            icon="share"
            label={t("settings.raspberryPis.setup.shareFile")}
            onPress={() => void sharePiSetupFile(result.configFile)}
          />
          <AppText size="sm">{`3. ${t("settings.raspberryPis.setup.stepBoot")}`}</AppText>
          <Surface style={{ gap: SPACING.sm }}>
            <AppText size="sm" weight="semibold" accessibilityRole="header">
              {t("settings.raspberryPis.setup.hotspotTitle")}
            </AppText>
            <AppText size="sm" tone="secondary">
              {t("settings.raspberryPis.setup.hotspot", { network: `${PI_SETUP_HOTSPOT_SSID_PREFIX}…` })}
            </AppText>
            <AppText size="xs" tone="secondary">
              {t("settings.raspberryPis.setup.codeLabel")}
            </AppText>
            <AppText size="lg" mono selectable>
              {code}
            </AppText>
            <AppText size="xs" tone="secondary">
              {t("settings.raspberryPis.setup.codeExpires", { date: formatShortDate(result.expiresAt) })}
            </AppText>
            <Button
              variant="secondary"
              icon="copy"
              label={t("settings.raspberryPis.setup.copyCode")}
              onPress={() => void copyCode(code)}
            />
          </Surface>
          {copyFailed ? <Callout tone="destructive" title={t("settings.raspberryPis.setup.copyFailed")} /> : null}
          <AppText size="sm" tone={linkedHost ? "success" : "secondary"} accessibilityLiveRegion="polite">
            {linkedHost
              ? t("settings.raspberryPis.setup.linked", { name: linkedHost.name })
              : t("settings.raspberryPis.setup.waiting")}
          </AppText>
        </PinnedActionsLayout>
      </View>
    );
  }

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={t("settings.raspberryPis.setup.title")}
        subtitle={t("settings.raspberryPis.setup.description")}
      />
      <PinnedActionsLayout
        actions={
          <Button
            size="lg"
            label={t("settings.raspberryPis.setup.create")}
            loading={createSetupCode.isPending}
            onPress={submit}
          />
        }
      >
        {createSetupCode.isError ? <Callout tone="destructive" title={createSetupCode.error.message} /> : null}
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <TextField
              label={t("settings.raspberryPis.nameLabel")}
              placeholder={t("settings.raspberryPis.namePlaceholder")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              returnKeyType="next"
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
        <Controller
          control={form.control}
          name="wifiName"
          render={({ field, fieldState }) => (
            <TextField
              label={t("settings.raspberryPis.setup.wifiNameLabel")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              returnKeyType="next"
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
        <AppText size="sm" tone="secondary">
          {t("settings.raspberryPis.setup.wifiNameDescription")}
        </AppText>
        <Controller
          control={form.control}
          name="wifiPassword"
          render={({ field, fieldState }) => (
            <TextField
              label={t("settings.raspberryPis.setup.wifiPasswordLabel")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              returnKeyType="next"
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
        <AppText size="sm" tone="secondary">
          {t("settings.raspberryPis.setup.wifiPasswordDescription")}
        </AppText>
        <Controller
          control={form.control}
          name="wifiCountry"
          render={({ field, fieldState }) => (
            <TextField
              label={t("settings.raspberryPis.setup.wifiCountryLabel")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              maxLength={2}
              returnKeyType="done"
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
        <AppText size="sm" tone="secondary">
          {t("settings.raspberryPis.setup.wifiCountryDescription")}
        </AppText>
      </PinnedActionsLayout>
    </View>
  );
}
