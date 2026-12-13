import type { PlayingCardImage } from "./interfaces/card.interface";

export function cardTileImageUrl(image: Partial<PlayingCardImage> | null | undefined): string | null {
  return image?.small || image?.normal || null;
}
