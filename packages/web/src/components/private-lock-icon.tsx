import { IconLock } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import type { PrivateLockIconProps } from "@/lib/interfaces/private-inventory";

export function PrivateLockIcon({ isPrivate, className }: PrivateLockIconProps) {
  const { t } = useTranslation();
  if (!isPrivate) return null;
  return (
    <IconLock
      role="img"
      aria-label={t("common:a11y.private")}
      className={cn("size-3.5 shrink-0 text-foreground/70", className)}
    />
  );
}
