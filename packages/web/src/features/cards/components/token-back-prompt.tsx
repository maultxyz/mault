import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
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
          <div
            role="group"
            aria-label={t("tokenBack.title")}
            className="mt-1.5 flex flex-wrap gap-1.5"
          >
            {tokenBacks.map(({ name }) => (
              <Button
                key={name}
                variant="outline"
                onClick={() => {
                  finishChoice(t("tokenBack.chosen", { back: name }));
                  onChoose(name);
                }}
              >
                {name}
              </Button>
            ))}
            <Button
              variant="outline"
              onClick={() => {
                finishChoice(t("tokenBack.noneChosen"));
                onChooseNone();
              }}
            >
              {t("tokenBack.none")}
            </Button>
          </div>
        </Callout>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
