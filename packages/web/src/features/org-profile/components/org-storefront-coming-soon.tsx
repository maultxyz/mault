import { PoweredByMault } from "@/features/public-cards/components/powered-by-mault";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import type { OrgStorefrontComingSoonProps } from "@/lib/interfaces/org-profile";
import { IconBuildingStore } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function OrgStorefrontComingSoon({ name }: OrgStorefrontComingSoonProps) {
  const { t } = useTranslation("org-profile");
  return (
    <main
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className="flex h-dvh flex-col items-center justify-center gap-3 bg-background p-6 text-center outline-none"
    >
      <IconBuildingStore className="size-8 text-foreground/70" aria-hidden />
      <h1 className="font-heading text-base font-semibold">
        {name || t("public.comingSoonFallbackTitle")}
      </h1>
      <p className="max-w-sm text-sm text-foreground/70">{t("public.comingSoonDescription")}</p>
      <PoweredByMault className="mt-6" />
    </main>
  );
}
