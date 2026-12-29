import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeOrderLines, toOrderLines } from "../src/lib/orders";

test("card numbers in names from older apps and saved picks are dropped", () => {
  const line = { name: "Pikachu - 030/128", collectorNumber: "030/128", quantity: 1, allocations: ["a"], picked: ["a"] };
  assert.equal(normalizeOrderLines([line])?.[0].name, "Pikachu");
  const [saved] = toOrderLines([line]);
  assert.equal(saved.name, "Pikachu");
  assert.deepEqual(saved.picked, ["a"]);
});

test("names without a card number stay as they are", () => {
  for (const name of ["Borrowing 100,000 Arrows", "Circle of Protection: Red", "Fire // Ice"]) {
    assert.equal(normalizeOrderLines([{ name, quantity: 1 }])?.[0].name, name);
  }
});
