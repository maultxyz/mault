import { PlanNotice } from "@/components/plan-notice";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useShopLogos } from "@/features/business/api/use-shop-logos";
import { ShopImageField } from "@/features/business/components/shop-image-field";
import { SHOP_LOGO_PREVIEW_CLASSES } from "@/lib/constants/shop-catalogs";
import { useTranslation } from "react-i18next";

export function ShopLogosSection() {
  const { t } = useTranslation("business");
  const {
    isEnabled,
    logos,
    isError,
    retry,
    isLoading,
    canManage,
    isLocked,
    uploadLogo,
    removeLogo,
  } = useShopLogos();
  if (!isEnabled) return null;

  const slots = [
    {
      theme: "light" as const,
      imageUrl: logos?.lightUrl ?? null,
      title: t("shopCatalogs.logos.light"),
      uploadLabel: t("shopCatalogs.logos.uploadLight"),
      replaceLabel: t("shopCatalogs.logos.replaceLight"),
      remove: t("shopCatalogs.logos.removeLight"),
    },
    {
      theme: "dark" as const,
      imageUrl: logos?.darkUrl ?? null,
      title: t("shopCatalogs.logos.dark"),
      uploadLabel: t("shopCatalogs.logos.uploadDark"),
      replaceLabel: t("shopCatalogs.logos.replaceDark"),
      remove: t("shopCatalogs.logos.removeDark"),
    },
  ];

  return (
    <SettingsSection
      heading={t("shopCatalogs.logos.heading")}
      description={t("shopCatalogs.logos.description")}
    >
      {isLocked && (
        <PlanNotice message={t("shopCatalogs.logos.upgrade")} linkLabel={t("upgrade.link")} />
      )}
      {isError ? (
        <div role="alert" className="flex items-center gap-2 text-control">
          {t("shopCatalogs.logos.loadFailed")}
          <Button variant="outline" onClick={retry}>
            {t("common:a11y.retry")}
          </Button>
        </div>
      ) : isLoading ? (
        <>
          <Skeleton className="h-22 w-full rounded-lg" />
          <Skeleton className="h-22 w-full rounded-lg" />
        </>
      ) : (
        <>
          <p className="text-xs text-foreground/70">{t("shopCatalogs.logos.hint")}</p>
          {slots.map(({ theme, imageUrl, ...copy }) => (
            <ShopImageField
              key={theme}
              imageUrl={imageUrl}
              fit="contain"
              previewClassName={SHOP_LOGO_PREVIEW_CLASSES[theme]}
              copy={{
                ...copy,
                previewAlt: copy.title,
                formats: t("shopCatalogs.logos.formats"),
                upload: t("shopCatalogs.logos.upload"),
              }}
              canEdit={canManage && !isLocked}
              isUploading={uploadLogo.isPending && uploadLogo.variables.theme === theme}
              isRemoving={removeLogo.isPending && removeLogo.variables === theme}
              onUpload={(file) => uploadLogo.mutate({ theme, file })}
              onRemove={() => removeLogo.mutate(theme)}
            />
          ))}
        </>
      )}
    </SettingsSection>
  );
}
