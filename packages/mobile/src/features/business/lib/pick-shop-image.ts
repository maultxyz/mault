import * as DocumentPicker from "expo-document-picker";
import { SHOP_PHOTO_MAX_UPLOAD_BYTES, SHOP_PHOTO_MIME_TYPES } from "@magic-vault/shared";
import type { PickedShopImage } from "@/lib/interfaces/shop-catalogs";

export async function pickShopImage(): Promise<PickedShopImage> {
  const result = await DocumentPicker.getDocumentAsync({ type: SHOP_PHOTO_MIME_TYPES, copyToCacheDirectory: true });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return { status: "canceled" };
  const mimeType = asset.mimeType ?? "";
  if (!SHOP_PHOTO_MIME_TYPES.includes(mimeType)) return { status: "wrongType" };
  if (asset.size != null && asset.size > SHOP_PHOTO_MAX_UPLOAD_BYTES) return { status: "tooLarge" };
  return { status: "picked", upload: { uri: asset.uri, fileName: asset.name, mimeType } };
}
