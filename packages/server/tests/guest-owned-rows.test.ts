import assert from "node:assert/strict";
import { test } from "node:test";
import { PgDialect } from "drizzle-orm/pg-core";
import { tradeOffers } from "../src/db/schema";
import { ownedByGuestSql } from "../src/lib/guest-keys";

const dialect = new PgDialect();

function render(guestKeyHash: string | null, guestUserId: string | null) {
  const condition = ownedByGuestSql(tradeOffers, guestKeyHash, guestUserId);
  return condition ? dialect.sqlToQuery(condition) : null;
}

test("a signed-out browser only reaches its own anonymous rows", () => {
  const query = render("key-hash", null);
  assert.match(query?.sql ?? "", /"guest_key_hash" = \$1 and "trade_offers"\."guest_user_id" is null/);
  assert.deepEqual(query?.params, ["key-hash"]);
});

test("a signed-in customer reaches their account's rows and this browser's anonymous rows", () => {
  const query = render("key-hash", "user-1");
  assert.match(query?.sql ?? "", /"guest_user_id" = \$1 or/);
  assert.deepEqual(query?.params, ["user-1", "key-hash"]);
});

test("no guest key and no account reaches nothing", () => {
  assert.equal(render(null, null), null);
});
