import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { OtherSidePicker } from "@/features/cards/components/other-side-picker";
import { OTHER_SIDE_ACCORDION_VALUE, OTHER_SIDE_SECTION_CLASS } from "@/lib/constants/cards";
import type { TokenBackPromptProps } from "@/lib/interfaces/cards";
import { tokenBackLabelParts } from "@magic-vault/shared";
import { IconCards } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function TokenBackPrompt({
  tokenBacks,
  selectedSide,
  needsChoice,
  onChoose,
  onChooseNone,
}: TokenBackPromptProps) {
  const { t } = useTranslation("cards");
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const finishChoice = (message: string) => {
    setIsOpen(false);
    containerRef.current?.focus();
    setAnnouncement(message);
  };

  if (tokenBacks.length === 0) return null;

  return (
    <div ref={containerRef} tabIndex={-1} className="outline-none">
      <Accordion
        value={isOpen ? [OTHER_SIDE_ACCORDION_VALUE] : []}
        onValueChange={(value) => setIsOpen(value.includes(OTHER_SIDE_ACCORDION_VALUE))}
      >
        <AccordionItem value={OTHER_SIDE_ACCORDION_VALUE} className={OTHER_SIDE_SECTION_CLASS}>
          <AccordionTrigger className="py-1 text-sm font-medium">
            <span className="flex min-w-0 items-center gap-1.5">
              <IconCards aria-hidden="true" className="size-4 shrink-0" />
              {t("tokenBack.title")}
              {needsChoice ? (
                <Badge variant="warning">{t("tokenBack.badge")}</Badge>
              ) : (
                <Badge variant="outline" className="min-w-0 truncate">
                  {selectedSide ? tokenBackLabelParts(selectedSide).name : t("tokenBackNone")}
                </Badge>
              )}
            </span>
          </AccordionTrigger>
          <AccordionContent className="gap-2 pb-0">
            <p className="text-sm text-foreground/70">{t("tokenBack.description")}</p>
            <OtherSidePicker
              sides={tokenBacks}
              selectedSide={selectedSide}
              isStrip
              onChoose={(side) => {
                finishChoice(t("tokenBack.chosen", { back: side }));
                onChoose(side);
              }}
              onChooseNone={
                needsChoice
                  ? () => {
                      finishChoice(t("tokenBack.noneChosen"));
                      onChooseNone();
                    }
                  : undefined
              }
            />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
