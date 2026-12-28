import { ShopLogo } from "@/features/public-cards/components/shop-logo";
import { ShopPhoto } from "@/features/public-cards/components/shop-photo";
import type { PublicOrgProfileLogoProps } from "@/lib/interfaces/org-profile";

export function PublicOrgProfileLogo({ info }: PublicOrgProfileLogoProps) {
  return (
    <ShopLogo
      logos={info.shopLogos}
      className="h-24 w-auto max-w-64 shrink-0"
      fallback={
        <ShopPhoto
          src={info.shopPhotoUrl}
          className="size-24 shrink-0 rounded-full object-cover shadow-popover ring-4 ring-background"
          fallback={
            <span
              aria-hidden
              className="flex size-24 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-4xl font-semibold text-primary-foreground shadow-popover ring-4 ring-background"
            >
              {info.displayName.trim().charAt(0).toUpperCase()}
            </span>
          }
        />
      }
    />
  );
}
