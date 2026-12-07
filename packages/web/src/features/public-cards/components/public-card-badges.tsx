import { Badge } from "@/components/ui/badge";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import type { PublicCardBadgesProps } from "@/lib/interfaces/public-cards";
import { cn } from "@/lib/utils";
import { DEFAULT_CARD_LANGUAGE, scanLanguage } from "@magic-vault/shared";

export function PublicCardBadges({ entry, className, children }: PublicCardBadgesProps) {
  const language = scanLanguage(entry);
  return (
    <span className={cn("flex flex-wrap gap-1", className)}>
      <Badge variant="secondary" className="shadow-md">
        {entry.condition}
      </Badge>
      {entry.isFoil && (
        <FoilFinishBadge foilType={entry.foilType} className="shadow-md" />
      )}
      {language !== (entry.card.lang || DEFAULT_CARD_LANGUAGE) && (
        <Badge variant="secondary" className="shadow-md">
          {language.toUpperCase()}
        </Badge>
      )}
      {children}
    </span>
  );
}
