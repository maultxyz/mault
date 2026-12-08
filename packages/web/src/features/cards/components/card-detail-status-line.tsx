import { CARD_DETAIL_STATUS_TONE_CLASSES } from "@/lib/constants/cards";
import type { CardDetailStatusLineProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";

export function CardDetailStatusLine({ statuses }: CardDetailStatusLineProps) {
  if (statuses.length === 0) return null;
  return (
    <ul className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-medium">
      {statuses.map((status) => (
        <li
          key={status.key}
          className={cn(
            "flex items-center gap-1 [&_svg]:size-3.5 [&_svg]:shrink-0",
            CARD_DETAIL_STATUS_TONE_CLASSES[status.tone],
          )}
        >
          {status.icon}
          {status.label}
        </li>
      ))}
    </ul>
  );
}
