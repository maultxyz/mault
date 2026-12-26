import { qrModulesPath } from "@magic-vault/shared";
import QRCode from "qrcode";

export function qrCodeModules(text: string): { path: string; moduleCount: number } {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
  return { path: qrModulesPath(modules), moduleCount: modules.size };
}
