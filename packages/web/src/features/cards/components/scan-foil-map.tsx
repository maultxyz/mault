import { ScanPhoto } from "@/components/scan-photo";
import { useScanFoilMapImage, useScanImage } from "@/features/cards/api/use-scan-image";
import { DetailSection } from "@/features/cards/components/detail-section";
import type { ScanFoilMapProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function ScanFoilMap({
  collectionGuid,
  scanId,
  cardName,
  orientation,
}: ScanFoilMapProps) {
  const { t } = useTranslation("cards");
  const { data: photoUrl } = useScanImage(collectionGuid, scanId);
  const { data: foilMapUrl } = useScanFoilMapImage(collectionGuid, scanId);
  if (!foilMapUrl) return null;

  return (
    <DetailSection title={t("technicalDetails.foilMap")}>
      <div className="grid max-w-lg grid-cols-2 gap-2">
        <ScanPhoto
          src={photoUrl}
          alt={t("technicalDetails.foilMapPhoto", { name: cardName })}
        />
        <ScanPhoto
          src={foilMapUrl}
          alt={t("technicalDetails.foilMapImage", { name: cardName })}
          className={cn(orientation === "rotated" && "rotate-180")}
        />
      </div>
      <p className="text-xs text-foreground/70">{t("technicalDetails.foilMapHint")}</p>
    </DetailSection>
  );
}
