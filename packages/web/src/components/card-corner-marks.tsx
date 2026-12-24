import { cardCornerMarksPath } from "@magic-vault/shared";
import type { CardCornerMarksProps } from "@/lib/interfaces/card-sheets";

export function CardCornerMarks({ cardWidth, cardHeight, mark }: CardCornerMarksProps) {
  return (
    <path
      d={cardCornerMarksPath(cardWidth, cardHeight, mark.length)}
      fill="none"
      stroke={mark.color}
      strokeWidth={mark.width}
    />
  );
}
