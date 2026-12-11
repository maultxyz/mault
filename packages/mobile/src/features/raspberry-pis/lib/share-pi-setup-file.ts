import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { buildPiSetupConfigFile, PI_SETUP_CONFIG_FILE_NAME, type PiSetupConfigFileInput } from "@magic-vault/shared";

export async function sharePiSetupFile(input: PiSetupConfigFileInput): Promise<void> {
  const file = new File(Paths.cache, PI_SETUP_CONFIG_FILE_NAME);
  if (file.exists) file.delete();
  file.create();
  file.write(buildPiSetupConfigFile(input));
  try {
    await Sharing.shareAsync(file.uri, {
      mimeType: "text/plain",
      UTI: "public.plain-text",
      dialogTitle: PI_SETUP_CONFIG_FILE_NAME,
    });
  } finally {
    file.delete();
  }
}
