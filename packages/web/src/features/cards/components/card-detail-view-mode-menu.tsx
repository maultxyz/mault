import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { useCardDetailViewMode } from "@/hooks/use-card-detail-view-mode";
import { CARD_DETAIL_VIEW_MODE_ICONS, CARD_DETAIL_VIEW_MODES } from "@/lib/constants/cards";
import { cn } from "@/lib/utils";
import { IconCheck } from "@tabler/icons-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

export function CardDetailViewModeMenu() {
  const { t } = useTranslation("cards");
  const [mode, setMode] = useCardDetailViewMode();
  const [isOpen, setIsOpen] = useState(false);
  const titleId = useId();
  const CurrentIcon = CARD_DETAIL_VIEW_MODE_ICONS[mode];
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        render={
          <Button
            size="icon"
            variant="outline"
            aria-label={t("cardDetailPanel.viewMode.label")}
          />
        }
      >
        <CurrentIcon />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 gap-1.5 p-1.5">
        <PopoverTitle id={titleId} className="px-2 pt-1 text-xs font-medium text-foreground/70">
          {t("cardDetailPanel.viewMode.title")}
        </PopoverTitle>
        <div role="radiogroup" aria-labelledby={titleId} className="flex flex-col">
          {CARD_DETAIL_VIEW_MODES.map((option) => {
            const OptionIcon = CARD_DETAIL_VIEW_MODE_ICONS[option];
            const isSelected = option === mode;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  setMode(option);
                  setIsOpen(false);
                }}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-control outline-none hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring",
                  isSelected && "font-medium",
                )}
              >
                <OptionIcon aria-hidden className="size-4 shrink-0 text-foreground/70" />
                <span className="flex-1">{t(`cardDetailPanel.viewMode.options.${option}`)}</span>
                {isSelected && <IconCheck aria-hidden className="size-4 shrink-0 text-primary" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
