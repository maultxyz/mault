import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, View } from "react-native";
import type { ShopLogos, ShopLogoTheme } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Surface } from "@/components/ui/surface";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { removeShopLogo, shopLogosQueryOptions, uploadShopLogo } from "@/features/business/api/shop-catalogs";
import { pickShopImage } from "@/features/business/lib/pick-shop-image";
import { billingQueryOptions } from "@/features/org/api/billing";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import {
  SHOP_LOGO_PREVIEW_BACKGROUNDS,
  SHOP_PHOTO_PREVIEW_HEIGHT,
  SHOP_PHOTO_PREVIEW_WIDTH,
} from "@/lib/constants/shop-catalogs";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import type { SettingsNotice } from "@/lib/interfaces/settings";
import type { ShopPhotoUpload } from "@/lib/interfaces/shop-catalogs";

export function ShopLogosSettings() {
  const { t } = useTranslation();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const isEnabled = billing.data?.featureFlags?.shopLogos === true;
  const access = useQuery(businessAccessQueryOptions(orgId));
  const locked = !!access.data?.isLocked;
  const canEdit = !!access.data?.canManageCatalogs && !locked;
  const logosOptions = shopLogosQueryOptions(orgId, isEnabled);
  const logos = useQuery(logosOptions);
  const [notice, setNotice] = useState<SettingsNotice | null>(null);

  const succeed = (next: ShopLogos, text: string) => {
    queryClient.setQueryData(logosOptions.queryKey, next);
    setNotice({ tone: "success", text });
    AccessibilityInfo.announceForAccessibility(text);
  };
  const fail = (error: Error) => setNotice({ tone: "destructive", text: error.message });
  const uploadLogo = useMutation({
    mutationFn: ({ theme, upload }: { theme: ShopLogoTheme; upload: ShopPhotoUpload }) => uploadShopLogo(theme, upload),
    onSuccess: (next) => succeed(next, t("settings.shopCatalogs.logos.uploaded")),
    onError: fail,
  });
  const removeLogo = useMutation({
    mutationFn: removeShopLogo,
    onSuccess: (next) => succeed(next, t("settings.shopCatalogs.logos.removed")),
    onError: fail,
  });

  if (!isEnabled) return null;

  const pickLogo = async (theme: ShopLogoTheme) => {
    setNotice(null);
    try {
      const picked = await pickShopImage();
      if (picked.status === "canceled") return;
      if (picked.status !== "picked") {
        fail(new Error(t(`settings.shopCatalogs.photo.${picked.status}`)));
        return;
      }
      uploadLogo.mutate({ theme, upload: picked.upload });
    } catch {
      fail(new Error(t("settings.shopCatalogs.logos.uploadFailed")));
    }
  };

  const confirmRemoveLogo = (theme: ShopLogoTheme) =>
    Alert.alert(t("settings.shopCatalogs.logos.removeConfirmTitle"), t("settings.shopCatalogs.logos.removeConfirmDescription"), [
      { text: t("settings.shopCatalogs.cancel"), style: "cancel" },
      { text: t("settings.shopCatalogs.photo.remove"), style: "destructive", onPress: () => removeLogo.mutate(theme) },
    ]);

  const slots = [
    {
      theme: "light" as const,
      url: logos.data?.lightUrl,
      title: t("settings.shopCatalogs.logos.light"),
      uploadLabel: t("settings.shopCatalogs.logos.uploadLight"),
      replaceLabel: t("settings.shopCatalogs.logos.replaceLight"),
      removeLabel: t("settings.shopCatalogs.logos.removeLight"),
    },
    {
      theme: "dark" as const,
      url: logos.data?.darkUrl,
      title: t("settings.shopCatalogs.logos.dark"),
      uploadLabel: t("settings.shopCatalogs.logos.uploadDark"),
      replaceLabel: t("settings.shopCatalogs.logos.replaceDark"),
      removeLabel: t("settings.shopCatalogs.logos.removeDark"),
    },
  ];

  return (
    <SettingsSection title={t("settings.shopCatalogs.logos.heading")} description={t("settings.shopCatalogs.logos.description")}>
      {locked ? <Callout tone="info" title={t("settings.shopCatalogs.logos.upgrade")} /> : null}
      {notice ? <Callout tone={notice.tone} title={notice.text} /> : null}
      {logos.isError && !logos.data ? (
        <QueryErrorState onRetry={() => void logos.refetch()} />
      ) : !logos.data ? (
        <ListSkeleton rows={2} />
      ) : (
        <>
          <AppText size="xs" tone="secondary">
            {t("settings.shopCatalogs.logos.hint")}
          </AppText>
          {slots.map((slot) => (
            <View key={slot.theme} style={{ gap: SPACING.sm }}>
              <Surface style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
                <View
                  style={{
                    width: SHOP_PHOTO_PREVIEW_WIDTH,
                    height: SHOP_PHOTO_PREVIEW_HEIGHT,
                    borderRadius: RADIUS.md,
                    borderWidth: 1,
                    borderColor: colors.border,
                    overflow: "hidden",
                    padding: SPACING.sm,
                    backgroundColor: SHOP_LOGO_PREVIEW_BACKGROUNDS[slot.theme],
                  }}
                >
                  {slot.url ? (
                    <Image
                      source={{ uri: slot.url }}
                      style={{ width: "100%", height: "100%" }}
                      contentFit="contain"
                      accessibilityLabel={slot.title}
                    />
                  ) : null}
                </View>
                <View style={{ flex: 1 }}>
                  <AppText>{slot.title}</AppText>
                  <AppText size="xs" tone="secondary">
                    {t("settings.shopCatalogs.logos.formats")}
                  </AppText>
                </View>
              </Surface>
              {canEdit ? (
                <ListGroup>
                  <ListRow
                    icon="upload"
                    title={slot.url ? slot.replaceLabel : slot.uploadLabel}
                    disabled={uploadLogo.isPending}
                    onPress={() => void pickLogo(slot.theme)}
                  />
                  {slot.url ? (
                    <ListRow
                      icon="trash"
                      tone="destructive"
                      title={slot.removeLabel}
                      disabled={removeLogo.isPending}
                      onPress={() => confirmRemoveLogo(slot.theme)}
                    />
                  ) : null}
                </ListGroup>
              ) : null}
            </View>
          ))}
        </>
      )}
    </SettingsSection>
  );
}
