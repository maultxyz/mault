import { CardImage } from "@/components/card-image";
import { CardTileCaption } from "@/features/cards/components/card-tile-caption";
import type { LookingForMostWantedTileProps } from "@/lib/interfaces/looking-for-list";
import { RarityGameKeyContext } from "@/lib/rarity-game-key-context";

export function LookingForMostWantedTile({ card, children }: LookingForMostWantedTileProps) {
  return (
    <li className="flex min-w-0 flex-col gap-1.5 rounded-card border bg-card p-1.5">
      <span className="relative block aspect-[2.5/3.5] overflow-hidden rounded-lg">
        <CardImage
          src={card.largeImageUrl ?? undefined}
          placeholderSrc={card.imageUrl ?? undefined}
          alt=""
        />
      </span>
      <RarityGameKeyContext value={card.gameKey}>
        <CardTileCaption
          className="flex-1"
          card={{
            name: card.name,
            rarity: card.rarity,
            set: card.setCode,
            setName: card.setName,
            collectorNumber: card.collectorNumber,
            lang: card.lang,
          }}
        />
      </RarityGameKeyContext>
      {children}
    </li>
  );
}
