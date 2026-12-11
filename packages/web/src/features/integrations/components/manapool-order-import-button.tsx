import { Button } from "@/components/ui/button";
import { useManapoolActions } from "@/features/integrations/api/use-manapool";
import type { ManapoolOrderImportButtonProps } from "@/lib/interfaces/business";
import { IconCloudDownload, IconLoader2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ManapoolOrderImportButton({ isCompact, buttonClassName }: ManapoolOrderImportButtonProps) {
  const { t } = useTranslation("business");
  const { canImportOrders, importOrders } = useManapoolActions();
  if (!canImportOrders) return null;
  const label = importOrders.isPending ? t("manapool.importingOrders") : t("manapool.importOrders");
  const icon = importOrders.isPending ? (
    <IconLoader2 className="animate-spin motion-reduce:animate-none" />
  ) : (
    <IconCloudDownload />
  );
  return isCompact ? (
    <Button
      variant="ghost"
      className={buttonClassName}
      aria-label={label}
      title={label}
      disabled={importOrders.isPending}
      onClick={() => importOrders.mutate()}
    >
      {icon}
    </Button>
  ) : (
    <Button
      variant="outline"
      className={buttonClassName}
      disabled={importOrders.isPending}
      onClick={() => importOrders.mutate()}
    >
      {icon}
      {label}
    </Button>
  );
}
