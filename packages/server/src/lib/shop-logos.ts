import { randomUUID } from "node:crypto";
import type { ShopLogos, ShopLogoTheme } from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import type { db, Transaction } from "../db";
import { orgSettings } from "../db/schema";
import { OBJECT_STORAGE_ENABLED } from "./constants/object-storage";
import {
  SHOP_LOGO_CONTENT_TYPE,
  SHOP_LOGO_MAX_HEIGHT,
  SHOP_LOGO_MAX_WIDTH,
  SHOP_LOGO_WEBP_QUALITY,
} from "./constants/shop-catalogs";
import type { StoredShopLogo, StoredShopLogos } from "./interfaces/shop-catalogs";
import { orgObjectPrefix, presignObjectUrl, putObject, toDataUrl } from "./object-storage";
import { sharpImage } from "./sharp-image";

export async function normalizeShopLogo(upload: Buffer): Promise<Buffer> {
  const upright = await sharpImage(upload).rotate().png().toBuffer();
  const { hasAlpha } = await sharpImage(upright).metadata();
  const logo = hasAlpha
    ? sharpImage(upright).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    : sharpImage(upright);
  return logo
    .resize({
      width: SHOP_LOGO_MAX_WIDTH,
      height: SHOP_LOGO_MAX_HEIGHT,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: SHOP_LOGO_WEBP_QUALITY })
    .toBuffer();
}

export async function storeShopLogo(
  orgId: string,
  theme: ShopLogoTheme,
  logo: Buffer,
): Promise<StoredShopLogo> {
  if (!OBJECT_STORAGE_ENABLED) {
    return { key: null, dataUrl: toDataUrl(logo, SHOP_LOGO_CONTENT_TYPE) };
  }
  const key = `${orgObjectPrefix(orgId)}shop/logo-${theme}-${randomUUID()}.webp`;
  await putObject(key, logo, SHOP_LOGO_CONTENT_TYPE);
  return { key, dataUrl: null };
}

export async function loadStoredShopLogos(
  runner: Transaction | typeof db,
  orgId: string,
): Promise<StoredShopLogos> {
  const [row] = await runner
    .select({
      lightKey: orgSettings.shopLogoLightKey,
      lightDataUrl: orgSettings.shopLogoLightDataUrl,
      darkKey: orgSettings.shopLogoDarkKey,
      darkDataUrl: orgSettings.shopLogoDarkDataUrl,
    })
    .from(orgSettings)
    .where(eq(orgSettings.orgId, orgId))
    .limit(1);
  return {
    light: { key: row?.lightKey ?? null, dataUrl: row?.lightDataUrl ?? null },
    dark: { key: row?.darkKey ?? null, dataUrl: row?.darkDataUrl ?? null },
  };
}

export async function saveShopLogo(
  tx: Transaction,
  orgId: string,
  theme: ShopLogoTheme,
  { key, dataUrl }: StoredShopLogo,
): Promise<void> {
  const values =
    theme === "light"
      ? { shopLogoLightKey: key, shopLogoLightDataUrl: dataUrl }
      : { shopLogoDarkKey: key, shopLogoDarkDataUrl: dataUrl };
  await tx
    .insert(orgSettings)
    .values({ orgId, ...values })
    .onConflictDoUpdate({
      target: [orgSettings.orgId],
      set: { ...values, updatedAt: new Date() },
    });
}

async function shopLogoUrl({ key, dataUrl }: StoredShopLogo): Promise<string | null> {
  return key && OBJECT_STORAGE_ENABLED ? presignObjectUrl(key) : dataUrl;
}

export async function resolveShopLogos({ light, dark }: StoredShopLogos): Promise<ShopLogos> {
  const [lightUrl, darkUrl] = await Promise.all([shopLogoUrl(light), shopLogoUrl(dark)]);
  return { lightUrl, darkUrl };
}
