import { Button } from "@/components/ui/button";
import { usePriceSource } from "@/hooks/use-price-source";
import { MOBILE_FILTER_CHIP_CLASS, MOBILE_FILTER_CHIP_IDLE_CLASS } from "@/lib/constants/nav";
import type { MostValuableCardButtonProps } from "@/lib/interfaces/collections";
import { cn } from "@/lib/utils";
import { IconTrophy } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MostValuableCardButton({ name, price, onSearch }: MostValuableCardButtonProps) {
  const { t } = useTranslation("collections");
  const { format } = usePriceSource();
  const formattedPrice = format(price);
  return (
    <Button
      variant="ghost"
      aria-label={t("mostValuable.a11y", { name, price: formattedPrice })}
      className={cn(MOBILE_FILTER_CHIP_CLASS, MOBILE_FILTER_CHIP_IDLE_CLASS, "mt-1 max-w-full self-start")}
      onClick={() => onSearch(name)}
    >
      <IconTrophy aria-hidden="true" />
      <span className="truncate">{t("mostValuable.label", { name, price: formattedPrice })}</span>
    </Button>
  );
}
