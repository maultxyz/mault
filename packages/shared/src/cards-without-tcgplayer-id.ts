import { csvEscape } from "./card-export";
import {
  CARDS_WITHOUT_TCGPLAYER_ID_HEADERS,
  TCGPLAYER_ID_EXPORT_COLUMNS,
} from "./constants/card-export.constant";
import type { CardWithoutTcgplayerId, ExportAdapter } from "./interfaces/card-export.interface";
import { parseCsvRows } from "./order-import";

export function cardsWithoutTcgplayerId(
  adapter: Pick<ExportAdapter, "key">,
  csv: string,
): CardWithoutTcgplayerId[] {
  const columns = TCGPLAYER_ID_EXPORT_COLUMNS[adapter.key];
  if (!columns) return [];
  const [headers = [], ...rows] = parseCsvRows(csv);
  const valueOf = (row: string[], header: string | undefined) =>
    header === undefined ? "" : (row[headers.indexOf(header)] ?? "").trim();
  const cardsByKey = new Map<string, CardWithoutTcgplayerId>();
  for (const row of rows) {
    if (valueOf(row, columns.tcgplayerId)) continue;
    const card: CardWithoutTcgplayerId = {
      name: valueOf(row, columns.name),
      setName: valueOf(row, columns.setName),
      number: valueOf(row, columns.number),
      condition: valueOf(row, columns.condition),
      printing: valueOf(row, columns.printing),
      quantity: Number(valueOf(row, columns.quantity)),
    };
    if (!card.name) continue;
    const key = JSON.stringify([card.name, card.setName, card.number, card.condition, card.printing]);
    const sameCard = cardsByKey.get(key);
    if (sameCard) sameCard.quantity += card.quantity;
    else cardsByKey.set(key, card);
  }
  return [...cardsByKey.values()];
}

export function cardsWithoutTcgplayerIdCount(cards: CardWithoutTcgplayerId[]): number {
  return cards.reduce((total, card) => total + card.quantity, 0);
}

export function cardsWithoutTcgplayerIdCsv(cards: CardWithoutTcgplayerId[]): string {
  return [
    CARDS_WITHOUT_TCGPLAYER_ID_HEADERS.join(","),
    ...cards.map((card) =>
      [card.name, card.setName, card.number, card.condition, card.printing, String(card.quantity)]
        .map(csvEscape)
        .join(","),
    ),
  ].join("\n");
}
