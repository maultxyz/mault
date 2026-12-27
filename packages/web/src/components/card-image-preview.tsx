import { CardImage } from "@/components/card-image";
import { PreviewCard, PreviewCardContent, PreviewCardTrigger } from "@/components/ui/preview-card";
import { CARD_IMAGE_PREVIEW_DELAY_MS } from "@/lib/constants/card-image";
import type { CardImagePreviewProps } from "@/lib/interfaces/card-image";
import { cn } from "@/lib/utils";

export function CardImagePreview({
  image,
  name,
  side = "right",
  className,
  children,
  ...openState
}: CardImagePreviewProps) {
  const src = image?.normal || image?.small;
  if (!src) return <span className={cn("block shrink-0", className)}>{children}</span>;
  return (
    <PreviewCard {...openState}>
      <PreviewCardTrigger
        delay={CARD_IMAGE_PREVIEW_DELAY_MS}
        closeDelay={0}
        render={<span className={cn("block shrink-0", className)} />}
      >
        {children}
      </PreviewCardTrigger>
      <PreviewCardContent side={side}>
        <CardImage
          src={src}
          placeholderSrc={image?.small ?? undefined}
          alt={name}
          className="aspect-[2.5/3.5] w-64 rounded-lg"
          loading="eager"
        />
      </PreviewCardContent>
    </PreviewCard>
  );
}
