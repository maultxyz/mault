import type { CardStampPrices, TokenBack } from "@magic-vault/shared";

export interface TokenBackPriceSource<PriceRecord> {
  productIdOf(back: TokenBack): number | null | undefined;
  recordFor(productId: number): PriceRecord | undefined;
  stampPricesOf(record: PriceRecord): CardStampPrices | null;
}
