import { CardImage } from "@/components/card-image";
import {
  LIBRARY_PREVIEW_FAN_CARD_CLASS,
  LIBRARY_PREVIEW_FAN_MAX_CARDS,
  LIBRARY_PREVIEW_FAN_POSITION_CLASSES,
} from "@/lib/constants/library";
import type { LibraryPreviewFanProps } from "@/lib/interfaces/library";
import { cn } from "@/lib/utils";

export function LibraryPreviewFan({ images }: LibraryPreviewFanProps) {
  const shown = images.slice(0, LIBRARY_PREVIEW_FAN_MAX_CARDS);
  const positions = LIBRARY_PREVIEW_FAN_POSITION_CLASSES[shown.length] ?? [];
  return (
    <span aria-hidden="true" className="relative block h-9 w-10 shrink-0">
      {shown.map((src, index) => (
        <span key={`${index}-${src}`} className={cn(LIBRARY_PREVIEW_FAN_CARD_CLASS, positions[index])}>
          <CardImage src={src} alt="" />
        </span>
      ))}
    </span>
  );
}
