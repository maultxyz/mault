import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { SHOP_LOGO_MAX_HEIGHT, SHOP_LOGO_MAX_WIDTH } from "../src/lib/constants/shop-catalogs";
import { normalizeShopLogo } from "../src/lib/shop-logos";

function solid(width: number, height: number, alpha: number) {
  return sharp({
    create: { width, height, channels: 4, background: { r: 200, g: 20, b: 20, alpha } },
  });
}

test("a transparent logo keeps its transparency and loses its empty margin", async () => {
  const mark = await solid(200, 100, 1).png().toBuffer();
  const hole = await solid(40, 40, 1).png().toBuffer();
  const logo = await sharp(mark).composite([{ input: hole, blend: "dest-out" }]).png().toBuffer();
  const upload = await solid(600, 600, 0).composite([{ input: logo }]).png().toBuffer();

  const normalized = await normalizeShopLogo(upload);
  const metadata = await sharp(normalized).metadata();
  assert.equal(metadata.format, "webp");
  assert.equal(metadata.hasAlpha, true);
  assert.deepEqual([metadata.width, metadata.height], [200, 100]);
  const { data } = await sharp(normalized).raw().toBuffer({ resolveWithObject: true });
  assert.equal(data[(50 * 200 + 100) * 4 + 3], 0);
});

test("a large logo is scaled down without changing its shape", async () => {
  const upload = await solid(3000, 1000, 1).flatten().jpeg().toBuffer();
  const metadata = await sharp(await normalizeShopLogo(upload)).metadata();
  assert.ok(metadata.width <= SHOP_LOGO_MAX_WIDTH && metadata.height <= SHOP_LOGO_MAX_HEIGHT);
  assert.deepEqual([metadata.width, metadata.height], [960, 320]);
});

test("a fully transparent image doesn't crash", async () => {
  const upload = await solid(50, 50, 0).png().toBuffer();
  assert.ok((await normalizeShopLogo(upload)).length > 0);
});

test("a file that isn't an image is refused", async () => {
  await assert.rejects(normalizeShopLogo(Buffer.from("not an image")));
});
