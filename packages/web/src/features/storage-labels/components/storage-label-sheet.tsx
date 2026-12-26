import { LabelBrand } from "@/components/label-brand";
import { LabelSheet } from "@/components/label-sheet";
import { qrCodeModules } from "@/features/storage-labels/lib/storage-label-sheet";
import type {
  StorageLabelProps,
  StorageLabelSheetProps,
} from "@/lib/interfaces/storage-labels";
import {
  buildStorageLabelQrUrl,
  STORAGE_LABEL_NAME_LINE_HEIGHT,
  STORAGE_LABEL_QR_QUIET_ZONE_MODULES,
  storageLabelLayout,
} from "@magic-vault/shared";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

function StorageLabel({ template, location, orgId }: StorageLabelProps) {
  const qrCode = useMemo(
    () =>
      qrCodeModules(
        buildStorageLabelQrUrl(
          window.location.origin,
          { locationGuid: location.guid, orgId },
          location.labelShortUrl,
        ),
      ),
    [location.guid, location.labelShortUrl, orgId],
  );
  const {
    padding,
    qrSize,
    qrTop,
    qrModuleSpan,
    qrQuietZoneSize,
    textLeft,
    textWidth,
    nameFontSize,
    detailFontSize,
  } = storageLabelLayout(template, location.name, qrCode.moduleCount);
  return (
    <>
      <g
        transform={`translate(${padding} ${qrTop}) scale(${qrSize / qrModuleSpan}) translate(${STORAGE_LABEL_QR_QUIET_ZONE_MODULES} ${STORAGE_LABEL_QR_QUIET_ZONE_MODULES})`}
      >
        <rect
          x={-STORAGE_LABEL_QR_QUIET_ZONE_MODULES}
          y={-STORAGE_LABEL_QR_QUIET_ZONE_MODULES}
          width={qrModuleSpan}
          height={qrModuleSpan}
          fill="#ffffff"
        />
        <path d={qrCode.path} fill="#000000" />
      </g>
      <foreignObject
        x={textLeft}
        y={qrTop + qrQuietZoneSize}
        width={textWidth}
        height={qrSize - qrQuietZoneSize * 2}
      >
        <div className="flex h-full flex-col justify-between text-black">
          <div
            className="line-clamp-2 min-w-0 font-heading font-semibold break-words"
            style={{
              fontSize: `${nameFontSize}px`,
              lineHeight: STORAGE_LABEL_NAME_LINE_HEIGHT,
            }}
          >
            {location.name}
          </div>
          <LabelBrand fontSize={detailFontSize} />
        </div>
      </foreignObject>
    </>
  );
}

export function StorageLabelSheet({
  template,
  locations,
  orgId,
  startPosition,
  visiblePages,
}: StorageLabelSheetProps) {
  const { t } = useTranslation("storage");
  return (
    <LabelSheet
      template={template}
      itemCount={locations.length}
      startPosition={startPosition}
      visiblePages={visiblePages}
      itemKey={(itemIndex) => locations[itemIndex].guid}
      renderLabel={(itemIndex) => (
        <StorageLabel template={template} location={locations[itemIndex]} orgId={orgId} />
      )}
      describePage={(itemIndexes, pageNumber) =>
        t("labels.sheet.pageDescription", {
          page: pageNumber,
          names: itemIndexes.map((itemIndex) => locations[itemIndex].name).join(", "),
        })
      }
    />
  );
}
