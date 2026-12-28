import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import type { ManapoolOrder } from "../src/lib/interfaces/manapool";
import { manapoolOrderLines } from "../src/lib/manapool/orders";
import { isValidManapoolWebhookSignature } from "../src/lib/manapool/webhook-signature";

const secret = "webhook-secret";
const rawBody = '{"order":{"id":"00000000-0000-4000-8000-000000000001"}}';
const timestamp = "1709680834";
const digest = createHmac("sha256", secret).update(`v1:${timestamp}:${rawBody}`).digest("hex");

function signed(overrides: Partial<Parameters<typeof isValidManapoolWebhookSignature>[0]> = {}) {
  return isValidManapoolWebhookSignature({
    secret,
    timestamp,
    signature: `t=${timestamp},v1=${digest}`,
    rawBody,
    nowSeconds: Number(timestamp) + 10,
    ...overrides,
  });
}

test("a Mana Pool webhook signature is the v1 HMAC of the timestamp and raw body", () => {
  assert.equal(signed(), true);
  assert.equal(signed({ rawBody: rawBody.replace("0001", "0002") }), false);
  assert.equal(signed({ secret: "other" }), false);
  assert.equal(signed({ signature: `t=${timestamp}` }), false);
  assert.equal(signed({ signature: undefined }), false);
});

test("webhooks older than five minutes are refused", () => {
  assert.equal(signed({ nowSeconds: Number(timestamp) + 301 }), false);
  assert.equal(signed({ nowSeconds: Number(timestamp) + 299 }), true);
});

function single(overrides: Record<string, unknown> = {}) {
  return {
    tcgplayer_id: 4841,
    name: "Lightning Bolt",
    set: "M10",
    number: "146",
    language_id: "JA",
    condition_id: "LP",
    finish_id: "FO",
    ...overrides,
  };
}

test("a Mana Pool order becomes pick lines for the singles still to ship", () => {
  const order: ManapoolOrder = {
    id: "00000000-0000-4000-8000-000000000001",
    created_at: "2026-12-01T00:00:00Z",
    label: "1234-5",
    items: [
      { product_type: "mtg_single", product: { single: single() }, quantity_to_ship: 2, price_cents: 1250 },
      { product_type: "mtg_sealed", product: { single: null }, quantity_to_ship: 1, price_cents: 9999 },
      { product_type: "mtg_single", product: { single: single() }, quantity_to_ship: 0, price_cents: 100 },
      {
        product_type: "mtg_single",
        product: { single: single({ tcgplayer_id: null, condition_id: "UC", finish_id: "NF", language_id: "XX" }) },
        quantity_to_ship: 1,
        price_cents: 50,
      },
    ],
  };
  const lines = manapoolOrderLines(order);
  assert.equal(lines.length, 2);
  assert.deepEqual(
    { ...lines[0] },
    {
      name: "Lightning Bolt",
      tcgplayerProductId: 4841,
      tcgplayerSkuId: null,
      cardmarketProductId: null,
      setCode: "m10",
      setName: null,
      collectorNumber: "146",
      condition: "LP",
      isFoil: true,
      quantity: 2,
      unitPrice: 12.5,
      orderRef: "1234-5",
      language: "ja",
    },
  );
  assert.equal(lines[1].tcgplayerProductId, null);
  assert.equal(lines[1].condition, null);
  assert.equal(lines[1].isFoil, false);
  assert.equal(lines[1].language, null);
});

test("an order with nothing to ship makes no pick lines", () => {
  assert.deepEqual(
    manapoolOrderLines({ id: "x", created_at: "", label: "1", items: [] }),
    [],
  );
});
