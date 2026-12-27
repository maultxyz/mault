import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import type { FinishChoicePromptProps } from "@/lib/interfaces/cards";
import { IconSparkles } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function FinishChoicePrompt({
  finishOptions,
  onChoose,
}: FinishChoicePromptProps) {
  const { t } = useTranslation("cards");
  const containerRef = useRef<HTMLDivElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const choose = (finish: string) => {
    containerRef.current?.focus();
    onChoose(finish);
    setAnnouncement(t("finishChoice.chosen", { finish }));
  };

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className={finishOptions.length > 0 ? "outline-none" : "sr-only"}
    >
      {finishOptions.length > 0 && (
        <Callout
          variant="warning"
          icon={IconSparkles}
          title={t("finishChoice.title")}
        >
          <p>{t("finishChoice.description")}</p>
          <div
            role="group"
            aria-label={t("finishChoice.title")}
            className="mt-1.5 flex flex-wrap gap-1.5"
          >
            {finishOptions.map((finish) => (
              <Button
                key={finish}
                variant="outline"
                onClick={() => choose(finish)}
              >
                {finish}
              </Button>
            ))}
          </div>
        </Callout>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
