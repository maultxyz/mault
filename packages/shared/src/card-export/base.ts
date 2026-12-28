import { toCardCondition } from "../card-condition";
import { effectiveCardmarketCondition } from "../card-condition-scales";
import { scanLanguage } from "../card-language";
import {
  CONDITION_EXPORT_LABELS,
  FOIL_FINISH_LABEL,
  NONFOIL_FINISH_LABEL,
} from "../constants/card-export.constant";
import type {
  ExportableCard,
  ExportAdapter,
  ExportContext,
  GroupBy,
  GroupedEntry,
} from "../interfaces/card-export.interface";
import type { CardCondition } from "../interfaces/card-condition.interface";
import type { CardStorageLocation } from "../interfaces/storage-locations.interface";
import { cardPriceFor } from "../price-source";
import type { PlayingCard } from "../interfaces/card.interface";
import { storageSlotParts } from "../storage-slot";

export function supportsGame(
  adapter: ExportAdapter,
  gameKey: string | undefined,
): boolean {
  return (
    adapter.games === "all" ||
    (gameKey !== undefined && adapter.games.includes(gameKey))
  );
}

export function csvEscape(val: string): string {
  return /[",\r\n]/.test(val) ? `"${val.replace(/"/g, '""')}"` : val;
}

export function conditionLabel(condition: CardCondition): string {
  return CONDITION_EXPORT_LABELS[condition];
}

export function finishLabel(
  isFoil: boolean,
  foilType: string | null | undefined,
): string {
  if (!isFoil) return NONFOIL_FINISH_LABEL;
  return foilType?.trim() || FOIL_FINISH_LABEL;
}

export function purchasePrice({ card, isFoil, foilType, stamp }: GroupedEntry): string {
  const price = cardPriceFor(card, { isFoil, foilType, stamp }, "tcgplayer");
  return price != null ? price.toFixed(2) : "";
}

export function listingPriceOr(entry: GroupedEntry, ctx: ExportContext, fallback: string): string {
  const listingPrice = ctx.listingPricesByEntryKey?.[exportEntryKey(entry)];
  return listingPrice != null ? listingPrice.toFixed(2) : fallback;
}

export function storageStackLabel(
  location: CardStorageLocation | undefined,
): string {
  if (!location) return "";
  const parts = storageSlotParts(location.position, location.batchSize);
  return parts ? `${location.name} #${parts.batch}` : location.name;
}

export function exportEntryKey(
  entry: Pick<GroupedEntry, "isFoil" | "foilType" | "stamp" | "condition" | "language"> &
    Partial<Pick<GroupedEntry, "cardmarketCondition">> & {
      card: Pick<PlayingCard, "id">;
    },
): string {
  const condition = entry.cardmarketCondition ?? effectiveCardmarketCondition(entry);
  return `${entry.card.id}:${entry.isFoil}:${entry.foilType ?? ""}:${entry.stamp ?? ""}:${condition}:${entry.language}`;
}

export function groupExportCards(
  cards: ExportableCard[],
  groupBy: GroupBy,
  combineDuplicates: boolean,
  splitByStorageStack = false,
): GroupedEntry[] {
  if (!combineDuplicates)
    return cards.map((entry) => ({
      card: entry.card,
      quantity: 1,
      isFoil: !!entry.isFoil,
      foilType: entry.foilType,
      stamp: entry.stamp,
      condition: toCardCondition(entry.condition),
      cardmarketCondition: effectiveCardmarketCondition(entry),
      language: scanLanguage(entry),
      binNumber: entry.binNumber,
      storageStack: storageStackLabel(entry.storageLocation),
    }));
  const grouped = new Map<string, GroupedEntry>();
  for (const entry of cards) {
    const isFoil = !!entry.isFoil;
    const condition = toCardCondition(entry.condition);
    const cardmarketCondition = effectiveCardmarketCondition(entry);
    const language = scanLanguage(entry);
    const storageStack = storageStackLabel(entry.storageLocation);
    const cardKey =
      groupBy === "card-foil"
        ? exportEntryKey({
            card: entry.card,
            isFoil,
            foilType: entry.foilType,
            stamp: entry.stamp,
            condition,
            cardmarketCondition,
            language,
          })
        : `${entry.card.id}:${entry.stamp ?? ""}:${cardmarketCondition}:${language}`;
    const key = splitByStorageStack ? `${cardKey}:${storageStack}` : cardKey;
    const existing = grouped.get(key);
    if (existing) existing.quantity++;
    else
      grouped.set(key, {
        card: entry.card,
        quantity: 1,
        isFoil,
        foilType: entry.foilType,
        stamp: entry.stamp,
        condition,
        cardmarketCondition,
        language,
        storageStack,
      });
  }
  return Array.from(grouped.values());
}

function mergeEntriesByRowKey(
  adapter: ExportAdapter,
  entries: GroupedEntry[],
  ctx: ExportContext,
): GroupedEntry[] {
  const rowKey = adapter.rowKey;
  if (!rowKey) return entries;
  const merged = new Map<string, GroupedEntry>();
  for (const entry of entries) {
    const key = rowKey(entry, ctx);
    const existing = merged.get(key);
    if (existing) existing.quantity += entry.quantity;
    else merged.set(key, { ...entry });
  }
  return Array.from(merged.values());
}

function oldestScanFirst(cards: ExportableCard[]): ExportableCard[] {
  return cards.every((card) => card.scannedAt != null)
    ? [...cards].sort((first, second) => first.scannedAt! - second.scannedAt!)
    : cards;
}

const dateSuffix = () => new Date().toISOString().slice(0, 10);

export function buildExportCsv(
  adapter: ExportAdapter,
  cards: ExportableCard[],
  ctx: ExportContext,
  combineDuplicates: boolean,
): string {
  const entries = adapter.exportsEachCopyInScanOrder
    ? groupExportCards(oldestScanFirst(cards), adapter.groupBy, false)
    : mergeEntriesByRowKey(
        adapter,
        groupExportCards(
          cards,
          adapter.groupBy,
          combineDuplicates,
          adapter.splitsRowsByStorageStack,
        ),
        ctx,
      );
  return [
    adapter.headers(ctx).join(","),
    ...entries.map((entry, rowIndex) => adapter.row(entry, ctx, rowIndex).join(",")),
  ].join("\n");
}

export function exportFilename(adapter: Pick<ExportAdapter, "filenameSlug">, slug: string): string {
  return `magic-vault-${adapter.filenameSlug}-${dateSuffix()}-${slug}.csv`;
}
