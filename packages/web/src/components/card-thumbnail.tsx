import { CardImagePreview } from "@/components/card-image-preview";
import type { CardThumbnailProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";

export function CardThumbnail({ image, previewName, className, loading = "lazy" }: CardThumbnailProps) {
  const thumbnail = (
    <span
      className={cn(
        "relative block aspect-[2.5/3.5] w-8 shrink-0 overflow-hidden rounded-md bg-muted",
        className,
      )}
    >
      {image?.small && (
        <img
          src={image.small}
          alt=""
          loading={loading}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
  return previewName ? (
    <CardImagePreview image={image} name={previewName}>
      {thumbnail}
    </CardImagePreview>
  ) : (
    thumbnail
  );
}
