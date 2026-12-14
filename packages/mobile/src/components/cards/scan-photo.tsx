import { CardArt } from "@/components/cards/card-art";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import type { ScanPhotoProps } from "@/lib/interfaces/cards";

export function ScanPhoto({ imageUrl, imageHeaders, accessibilityLabel, style }: ScanPhotoProps) {
  return (
    <CardArt
      imageUrl={imageUrl}
      imageHeaders={imageHeaders}
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
      contentFit="fill"
      style={[{ width: "100%", aspectRatio: CARD_ASPECT_RATIO }, style]}
    />
  );
}
