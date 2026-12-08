import { View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { LIBRARY_PREVIEW_FAN, LIBRARY_PREVIEW_FAN_WIDTH } from "@/lib/constants/library";
import type { CollectionPreviewFanProps } from "@/lib/interfaces/library";

export function CollectionPreviewFan({ imageUrls }: CollectionPreviewFanProps) {
  const shown = imageUrls.slice(0, LIBRARY_PREVIEW_FAN.maxCards);
  const centeredLeft = (LIBRARY_PREVIEW_FAN_WIDTH - LIBRARY_PREVIEW_FAN.thumbnailWidth) / 2;
  const layers = shown.map((imageUrl, index) => {
    const spread = index - (shown.length - 1) / 2;
    return (
      <View
        key={`${index}-${imageUrl}`}
        style={{
          position: "absolute",
          top: 0,
          left: centeredLeft + spread * LIBRARY_PREVIEW_FAN.offset,
          transform: [{ rotate: `${spread * LIBRARY_PREVIEW_FAN.rotationStepDegrees}deg` }],
        }}
      >
        <CardThumbnail imageUrl={imageUrl} width={LIBRARY_PREVIEW_FAN.thumbnailWidth} />
      </View>
    );
  });
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ width: LIBRARY_PREVIEW_FAN_WIDTH, height: LIBRARY_PREVIEW_FAN.thumbnailWidth / CARD_ASPECT_RATIO }}
    >
      {layers.reverse()}
    </View>
  );
}
