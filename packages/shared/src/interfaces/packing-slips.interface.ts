import type { CardCondition } from "./card-condition.interface";
import type { PlayingCardImage } from "./card.interface";

export interface PackingSlipRow {
  key: string;
  image: PlayingCardImage | null;
  name: string;
  setCode: string | null;
  collectorNumber: string | null;
  condition: CardCondition | null;
  isFoil: boolean;
  quantity: number;
  unitPrice: number | null;
}

export interface PackingSlipUnavailableLine {
  name: string;
  quantity: number;
}

export interface PackingSlipData {
  key: string;
  orderGuid: string;
  pickName: string;
  orderRef: string | null;
  date: string;
  rows: PackingSlipRow[];
  unavailable: PackingSlipUnavailableLine[];
}

export interface PackingSlipPrintOptions {
  showsPrices: boolean;
  showsImages: boolean;
}
