import { PRINTING_MARK_VERSION, type CardCatalogManifest } from "@magic-vault/shared";
import { CARD_EMBEDDING_VERSION } from "../constants/sync";

export function cardCatalogIncompatibility(
  manifest: CardCatalogManifest,
): string | null {
  if (manifest.embeddingVersion !== CARD_EMBEDDING_VERSION) {
    return `The published catalogs use card embedding version ${manifest.embeddingVersion}, this Mault uses ${CARD_EMBEDDING_VERSION}. Update Mault (mault update), or wait for the catalogs to be republished.`;
  }
  if (manifest.printingMarkVersion !== PRINTING_MARK_VERSION) {
    return `The published catalogs use printing mark version ${manifest.printingMarkVersion}, this Mault uses ${PRINTING_MARK_VERSION}. Update Mault (mault update), or wait for the catalogs to be republished.`;
  }
  return null;
}
