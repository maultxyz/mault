import { CardImage } from "@/components/card-image";
import type { ScanPhotoProps } from "@/lib/interfaces/card-image";
import { cn } from "@/lib/utils";

export function ScanPhoto({ src, alt, className, loading }: ScanPhotoProps) {
  return (
    <CardImage
      src={src}
      alt={alt}
      loading={loading}
      fit="fill"
      className={cn("aspect-[2.5/3.5] h-auto w-full", className)}
    />
  );
}
