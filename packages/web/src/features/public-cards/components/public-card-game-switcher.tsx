import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PublicCardGameSwitcherProps } from "@/lib/interfaces/public-cards";
import { useTranslation } from "react-i18next";

export function PublicCardGameSwitcher({
  games,
  selectedGameKey,
  onChange,
}: PublicCardGameSwitcherProps) {
  const { t } = useTranslation("cards");

  return (
    <Select value={selectedGameKey} onValueChange={(gameKey) => onChange(gameKey as string)}>
      <SelectTrigger
        aria-label={t("publicBrowse.gameFilter")}
        className="w-full min-w-0 md:w-auto md:max-w-56 md:shrink-0"
      >
        <SelectValue>{games.find((game) => game.key === selectedGameKey)?.name}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {games.map((game) => (
          <SelectItem key={game.key} value={game.key}>
            {game.name}
            <span className="text-xs text-foreground/70 tabular-nums">{game.cardCount}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
