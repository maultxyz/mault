import { Button } from "@/components/ui/button";
import type { PublicCardGameSwitcherProps } from "@/lib/interfaces/public-cards";
import { useTranslation } from "react-i18next";

export function PublicCardGameSwitcher({
  games,
  cardCount,
  selectedGameKey,
  onChange,
}: PublicCardGameSwitcherProps) {
  const { t } = useTranslation("cards");
  const options = [
    { key: null, name: t("publicBrowse.allGames"), cardCount },
    ...games,
  ];

  return (
    <div
      role="group"
      aria-label={t("publicBrowse.gameFilter")}
      className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto p-1 md:mb-1 md:flex-wrap"
    >
      {options.map((option) => {
        const isSelected = option.key === selectedGameKey;
        return (
          <Button
            key={option.key ?? "all-games"}
            variant={isSelected ? "selected" : "outline"}
            className="shrink-0"
            aria-pressed={isSelected}
            onClick={() => onChange(option.key)}
          >
            {option.name}
            <span className="text-xs tabular-nums">{option.cardCount}</span>
          </Button>
        );
      })}
    </div>
  );
}
