import type { PackingSlipData } from "@magic-vault/shared";

export interface PackingSlipsHtmlInput {
  slips: PackingSlipData[];
  shopName: string;
  logoUrl: string | null;
  showsPrices: boolean;
  showsImages: boolean;
  formatPrice: (value: number) => string;
  formatDate: (value: string) => string;
  language: string;
  strings: PackingSlipHtmlStrings;
}

export interface PackingSlipHtmlStrings {
  documentTitle: string;
  title: string;
  orderRef: (order: string) => string;
  quantity: string;
  image: string;
  card: string;
  set: string;
  condition: string;
  unitPrice: string;
  lineTotal: string;
  foil: string;
  items: string;
  subtotal: string;
  unavailableTitle: string;
  unavailableLine: (name: string, count: number) => string;
  thanks: string;
}
