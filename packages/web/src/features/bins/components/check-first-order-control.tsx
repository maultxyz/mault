import { Button } from "@/components/ui/button";
import type { CheckFirstOrderControlProps } from "@/lib/interfaces/bins";
import { IconArrowDown, IconArrowUp } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CheckFirstOrderControl({
  position,
  count,
  onMove,
}: CheckFirstOrderControlProps) {
  const { t } = useTranslation("bins");
  return (
    <div className="flex items-center gap-1.5">
      <span role="status" className="text-xs text-foreground/70">
        {t("ruleBuilder.checkFirst.position", { position, count })}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t("ruleBuilder.checkFirst.earlier")}
        disabled={position <= 1}
        onClick={() => onMove("earlier")}
      >
        <IconArrowUp />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t("ruleBuilder.checkFirst.later")}
        disabled={position >= count}
        onClick={() => onMove("later")}
      >
        <IconArrowDown />
      </Button>
    </div>
  );
}
