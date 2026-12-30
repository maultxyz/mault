import { useIsMobile } from "@/hooks/use-is-mobile";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { AddCardButtonGroupProps } from "@/lib/interfaces/cards";
import { IconBolt, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function AddCardButtonGroup({
  onAddCard,
  onQuickAdd,
  isAddCardDisabled,
  className,
}: AddCardButtonGroupProps) {
  const { t } = useTranslation("cards");
  const isMobile = useIsMobile();
  const quickAddLabel = t("quickAdd.button");
  return (
    <ButtonGroup className={className}>
      {onQuickAdd && !isMobile && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="icon"
                aria-label={quickAddLabel}
                disabled={isAddCardDisabled}
                onClick={onQuickAdd}
              >
                <IconBolt />
              </Button>
            }
          />
          <TooltipContent>{quickAddLabel}</TooltipContent>
        </Tooltip>
      )}
      <Button
        variant="outline"
        disabled={isAddCardDisabled}
        onClick={isMobile && onQuickAdd ? onQuickAdd : onAddCard}
      >
        <IconPlus />
        {t("addCard.button")}
      </Button>
    </ButtonGroup>
  );
}
