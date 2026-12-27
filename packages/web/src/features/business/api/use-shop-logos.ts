import { useBusinessAccess } from "@/features/business/api/use-business";
import { unwrapShopCatalogResult } from "@/features/business/lib/shop-catalog-result";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { toast } from "@/lib/toast";
import type { ShopLogos, ShopLogoTheme } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { removeShopLogo, shopLogosQueryOptions, uploadShopLogo } from "./shop-catalogs";

export function useShopLogos() {
  const { t } = useTranslation("business");
  const { activeOrg } = useOrg();
  const { access } = useBusinessAccess();
  const queryClient = useQueryClient();
  const isEnabled = useFeatureFlag("shopLogos");
  const logosOptions = shopLogosQueryOptions(activeOrg?.id, isEnabled);
  const logos = useQuery(logosOptions);
  const showLogos = (next: ShopLogos) => queryClient.setQueryData(logosOptions.queryKey, next);
  const onError = (error: Error) => toast.error(error.message);

  const uploadLogo = useMutation({
    mutationFn: async ({ theme, file }: { theme: ShopLogoTheme; file: File }) =>
      unwrapShopCatalogResult(
        await uploadShopLogo(theme, file),
        t("shopCatalogs.logos.uploadFailed"),
      ),
    onSuccess: (next) => {
      showLogos(next);
      toast.success(t("shopCatalogs.logos.uploaded"));
    },
    onError,
  });

  const removeLogo = useMutation({
    mutationFn: async (theme: ShopLogoTheme) =>
      unwrapShopCatalogResult(await removeShopLogo(theme), t("shopCatalogs.logos.removeFailed")),
    onSuccess: (next) => {
      showLogos(next);
      toast.success(t("shopCatalogs.logos.removed"));
    },
    onError,
  });

  return {
    isEnabled,
    logos: logos.data,
    isError: logos.isError,
    retry: () => void logos.refetch(),
    isLoading: logos.isLoading || !access,
    canManage: !!access?.canManageCatalogs,
    isLocked: !!access?.isLocked,
    uploadLogo,
    removeLogo,
  };
}
