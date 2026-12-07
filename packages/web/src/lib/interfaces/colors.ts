import type { RarityTier } from "@magic-vault/shared";

export interface Swatch {
  bg: string;
  textClass: string;
}

export interface RaritySwatch extends Swatch {
  tier: RarityTier | null;
}
