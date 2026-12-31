import { Callout } from "@/components/callout";
import { OtherSidePicker } from "@/features/cards/components/other-side-picker";
import type { TokenBackPromptProps } from "@/lib/interfaces/cards";
import { IconCards } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function TokenBackPrompt({
  tokenBacks,
  onChoose,
  onChooseNone,
}: TokenBackPromptProps) {
  const { t } = useTranslation("cards");
  const containerRef = useRef<HTMLDivElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const finishChoice = (message: string) => {
    containerRef.current?.focus();
    setAnnouncement(message);
  };

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className={tokenBacks.length > 0 ? "outline-none" : "sr-only"}
    >
      {tokenBacks.length > 0 && (
        <Callout variant="warning" icon={IconCards} title={t("tokenBack.title")}>
          <p>{t("tokenBack.description")}</p>
          <div className="mt-2">
            <OtherSidePicker
              sides={tokenBacks}
              selectedSide={null}
              onChoose={(side) => {
                finishChoice(t("tokenBack.chosen", { back: side }));
                onChoose(side);
              }}
              onChooseNone={() => {
                finishChoice(t("tokenBack.noneChosen"));
                onChooseNone();
              }}
            />
          </div>
        </Callout>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
