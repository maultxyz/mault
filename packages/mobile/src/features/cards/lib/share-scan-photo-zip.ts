import { SCAN_PHOTO_ZIP_CONTENT_TYPE } from "@magic-vault/shared";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { prepareScanPhotoZipDownload } from "@/features/cards/api/scan-photo-zips";
import { API_BASE } from "@/lib/constants/config";

export async function shareScanPhotoZip(jobGuid: string): Promise<void> {
  const { path, fileName } = await prepareScanPhotoZipDownload(jobGuid);
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  const downloaded = await File.downloadFileAsync(`${API_BASE}${path}`, file);
  await Sharing.shareAsync(downloaded.uri, {
    mimeType: SCAN_PHOTO_ZIP_CONTENT_TYPE,
    UTI: "public.zip-archive",
    dialogTitle: fileName,
  });
}
