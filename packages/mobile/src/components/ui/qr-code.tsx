import { qrModulesPath } from "@magic-vault/shared";
import QRCode from "qrcode";
import { useMemo } from "react";
import Svg, { Path, Rect } from "react-native-svg";
import { QR_CODE_QUIET_ZONE_MODULES } from "@/lib/constants/share-links";
import type { QrCodeProps } from "@/lib/interfaces/ui";

export function QrCode({ value, size, accessibilityLabel }: QrCodeProps) {
  const { modulePath, moduleCount } = useMemo(() => {
    const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
    return { modulePath: qrModulesPath(modules), moduleCount: modules.size };
  }, [value]);
  const viewBoxSize = moduleCount + QR_CODE_QUIET_ZONE_MODULES * 2;

  return (
    <Svg
      width={size}
      height={size}
      viewBox={`${-QR_CODE_QUIET_ZONE_MODULES} ${-QR_CODE_QUIET_ZONE_MODULES} ${viewBoxSize} ${viewBoxSize}`}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <Rect
        x={-QR_CODE_QUIET_ZONE_MODULES}
        y={-QR_CODE_QUIET_ZONE_MODULES}
        width={viewBoxSize}
        height={viewBoxSize}
        fill="#ffffff"
      />
      <Path d={modulePath} fill="#000000" />
    </Svg>
  );
}
