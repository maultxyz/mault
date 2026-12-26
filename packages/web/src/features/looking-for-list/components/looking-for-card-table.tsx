import { CardImage } from "@/components/card-image";
import { CardImagePreview } from "@/components/card-image-preview";
import { RarityBadge } from "@/components/rarity-badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { LookingForCardTableProps } from "@/lib/interfaces/looking-for-list";
import { RarityGameKeyContext } from "@/lib/rarity-game-key-context";
import { cn } from "@/lib/utils";
import {
  DEFAULT_CARD_LANGUAGE,
  lookingForCardKey,
  lookingForCardSubtitle,
  type LookingForListCard,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function LookingForCardTable<Card extends LookingForListCard>({
  cards,
  games,
  columns = [],
  selection,
  renderActions,
}: LookingForCardTableProps<Card>) {
  const { t } = useTranslation("cards");
  const isMobile = useIsMobile();
  const showsGame = games.length > 1;
  const gameNames = new Map(games.map((game) => [game.key, game.name]));
  const languageOf = (card: Card) =>
    card.lang === DEFAULT_CARD_LANGUAGE ? null : card.lang.toUpperCase();
  const rowCheckbox = (card: Card) =>
    selection && (
      <Checkbox
        aria-label={t("scannedCardTable.selectRow", { name: card.name })}
        checked={selection.isSelected(card)}
        onCheckedChange={() => selection.onToggle(card)}
      />
    );
  const thumbnail = (card: Card) => (
    <CardImagePreview
      image={{ small: card.imageUrl, normal: card.largeImageUrl }}
      name={card.name}
      className="w-fit"
    >
      <span className="relative block aspect-[2.5/3.5] h-14 overflow-hidden rounded-sm md:h-12">
        <CardImage src={card.imageUrl ?? undefined} alt="" />
      </span>
    </CardImagePreview>
  );

  if (isMobile) {
    return (
      <ul className="flex flex-col divide-y divide-border rounded-card border bg-card px-3">
        {cards.map((card) => (
          <li key={lookingForCardKey(card)} className="flex items-center gap-3 py-2">
            {rowCheckbox(card)}
            {thumbnail(card)}
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="line-clamp-2 text-control font-medium">{card.name}</span>
              <span className="truncate text-xs text-foreground/70">
                {[
                  lookingForCardSubtitle(card),
                  languageOf(card),
                  showsGame ? (gameNames.get(card.gameKey) ?? card.gameKey) : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              {columns.length > 0 && (
                <span className="flex flex-wrap gap-x-2 text-xs tabular-nums">
                  {columns.map((column) => (
                    <span key={column.key}>
                      <span className="sr-only">{column.label}: </span>
                      {column.render(card)}
                    </span>
                  ))}
                </span>
              )}
            </div>
            {renderActions && (
              <div className="flex shrink-0 items-center">{renderActions(card)}</div>
            )}
          </li>
        ))}
      </ul>
    );
  }

  const selectedCount = selection ? cards.filter(selection.isSelected).length : 0;

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {selection && (
            <TableHead className="w-8">
              <Checkbox
                aria-label={t("scannedCardTable.selectPage")}
                checked={cards.length > 0 && selectedCount === cards.length}
                indeterminate={selectedCount > 0 && selectedCount < cards.length}
                onCheckedChange={selection.onToggleAll}
              />
            </TableHead>
          )}
          <TableHead className="w-12">
            <span className="sr-only">{t("scannedCardTable.image")}</span>
          </TableHead>
          <TableHead>{t("scannedCardTable.name")}</TableHead>
          <TableHead>{t("scannedCardTable.set")}</TableHead>
          <TableHead>{t("lookingFor.list.number")}</TableHead>
          {showsGame && <TableHead>{t("lookingFor.list.game")}</TableHead>}
          {columns.map((column) => (
            <TableHead key={column.key} className={cn(column.alignsEnd && "text-right")}>
              {column.label}
            </TableHead>
          ))}
          {renderActions && (
            <TableHead className="w-0">
              <span className="sr-only">{t("lookingFor.list.actions")}</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {cards.map((card) => (
          <TableRow
            key={lookingForCardKey(card)}
            data-state={selection?.isSelected(card) ? "selected" : undefined}
          >
            {selection && <TableCell>{rowCheckbox(card)}</TableCell>}
            <TableCell>{thumbnail(card)}</TableCell>
            <TableCell className="max-w-72">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-control font-medium" title={card.name}>
                  {card.name}
                </span>
                {languageOf(card) && (
                  <span className="shrink-0 font-semibold text-foreground/70">
                    {languageOf(card)}
                  </span>
                )}
              </span>
            </TableCell>
            <TableCell className="max-w-56">
              <span className="flex min-w-0 items-center gap-1.5">
                <RarityGameKeyContext value={card.gameKey}>
                  <RarityBadge rarity={card.rarity} />
                </RarityGameKeyContext>
                <span className="truncate" title={card.setName}>
                  {card.setName || card.setCode.toUpperCase()}
                </span>
              </span>
            </TableCell>
            <TableCell className="tabular-nums">
              {card.collectorNumber && `#${card.collectorNumber}`}
            </TableCell>
            {showsGame && (
              <TableCell>{gameNames.get(card.gameKey) ?? card.gameKey}</TableCell>
            )}
            {columns.map((column) => (
              <TableCell
                key={column.key}
                className={cn("tabular-nums", column.alignsEnd && "text-right")}
              >
                {column.render(card)}
              </TableCell>
            ))}
            {renderActions && (
              <TableCell>
                <div className="flex items-center justify-end gap-1.5">{renderActions(card)}</div>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
