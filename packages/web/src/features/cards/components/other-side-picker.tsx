import { CardImage } from "@/components/card-image";
import { Button } from "@/components/ui/button";
import {
  OTHER_SIDE_PICKER_GRID_CLASS,
  OTHER_SIDE_PICKER_STRIP_CLASS,
  OTHER_SIDE_STRIP_TILE_CLASS,
} from "@/lib/constants/cards";
import type { OtherSidePickerProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { tokenBackLabelParts } from "@magic-vault/shared";
import { IconCards, IconCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function OtherSidePicker({
  sides,
  selectedSide,
  disabled = false,
  isStrip = false,
  onChoose,
  onChooseNone,
}: OtherSidePickerProps) {
  const { t } = useTranslation("cards");

  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label={t("tokenBack.title")} className={isStrip ? OTHER_SIDE_PICKER_STRIP_CLASS : OTHER_SIDE_PICKER_GRID_CLASS}>
        {sides.map((side) => {
          const parts = tokenBackLabelParts(side.name);
          const isSelected = side.name === selectedSide;
          return (
            <button
              key={side.name}
              type="button"
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => onChoose(side.name)}
              className={cn(
                "group/side relative flex min-w-0 flex-col gap-1 rounded-lg border p-1.5 text-left outline-none transition-colors hover:bg-foreground/6 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
                isStrip && OTHER_SIDE_STRIP_TILE_CLASS,
                isSelected && "border-primary ring-1 ring-primary",
              )}
            >
              <span className="relative block aspect-[5/7] overflow-hidden rounded-md">
                {side.image ? (
                  <CardImage src={side.image.normal} placeholderSrc={side.image.small} alt="" />
                ) : (
                  <span className="flex size-full items-center justify-center bg-foreground/6 text-foreground/70">
                    <IconCards aria-hidden="true" />
                  </span>
                )}
                {isSelected && (
                  <span className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-popover">
                    <IconCheck aria-hidden="true" className="size-4" />
                  </span>
                )}
              </span>
              <span className="truncate text-control font-medium">{parts.name}</span>
              {(parts.number || parts.detail) && (
                <span className="truncate text-xs text-foreground/70">
                  {[parts.number && t("tokenBack.number", { number: parts.number }), parts.detail]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {onChooseNone && (
        <Button variant="ghost" className="self-start" disabled={disabled} onClick={onChooseNone}>
          {t("tokenBack.none")}
        </Button>
      )}
    </div>
  );
}
