import { CardImage } from "@/components/card-image";
import { OtherSideDialog } from "@/features/cards/components/other-side-dialog";
import type { OtherSideFieldProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { tokenBackLabelParts, tokenBackOf } from "@magic-vault/shared";
import { IconCards, IconChevronRight } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function OtherSideField({
  id,
  card,
  selectedSide,
  disabled = false,
  className,
  onChange,
}: OtherSideFieldProps) {
  const { t } = useTranslation("cards");
  const [isOpen, setIsOpen] = useState(false);
  const side = tokenBackOf(card, selectedSide);
  const sideName = selectedSide ? tokenBackLabelParts(selectedSide).name : t("tokenBackNone");

  return (
    <>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={`${sideName}, ${t("tokenBackLabel")}`}
        onClick={() => setIsOpen(true)}
        className={cn(
          "flex min-w-0 items-center gap-2 rounded-lg border border-input p-1 pr-2 text-left text-control outline-none transition-colors hover:bg-foreground/6 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
      >
        <span className="block aspect-[5/7] w-6 shrink-0 overflow-hidden rounded-sm">
          {side?.image ? (
            <CardImage src={side.image.small} alt="" />
          ) : (
            <span className="flex size-full items-center justify-center bg-foreground/6 text-foreground/70">
              <IconCards aria-hidden="true" className="size-3.5" />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1 truncate">{sideName}</span>
        <IconChevronRight aria-hidden="true" className="size-4 shrink-0 text-foreground/70" />
      </button>
      <OtherSideDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        sides={card?.tokenBacks ?? []}
        selectedSide={selectedSide}
        onChange={onChange}
      />
    </>
  );
}
