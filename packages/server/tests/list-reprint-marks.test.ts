import assert from "node:assert/strict";
import { test } from "node:test";
import { scryfallPrintedCollectorLine } from "../src/lib/adapters/scryfall/search";
import { PRINTING_MARK_GROUP_KEY_WITHOUT_REFERENCE } from "../src/lib/constants/printing-marks";
import { withOriginalSetSymbols } from "../src/lib/printing-marks/list-reprints";
import { candidateReference } from "../src/lib/printing-marks/references";

const original = {
  cardId: "m20-91",
  setCode: "m20",
  collectorNumber: "91",
  groups: { listIcon: "plain|2015|black", setSymbol: "set|normal|2015|black||m20|uncommon" },
};
const listReprint = {
  cardId: "plst-m20-91",
  setCode: "plst",
  collectorNumber: "M20-91",
  groups: { listIcon: "list|2015", setSymbol: "set|normal|2015|black||plst|uncommon" },
};

test("a List reprint is compared with its original printing's set symbol", () => {
  for (const printings of [
    [original, listReprint],
    [listReprint, original],
  ]) {
    const candidates = withOriginalSetSymbols(printings, scryfallPrintedCollectorLine);
    const groupsOf = (cardId: string) =>
      candidates.find((candidate) => candidate.cardId === cardId)?.groups;
    assert.equal(groupsOf("plst-m20-91")?.setSymbol, original.groups.setSymbol);
    assert.equal(groupsOf("plst-m20-91")?.listIcon, "list|2015");
    assert.deepEqual(groupsOf("m20-91"), original.groups);
  }
});

test("a List reprint without its original printing has no set symbol to compare", () => {
  const [candidate] = withOriginalSetSymbols(
    [listReprint, { ...original, setCode: "m21" }],
    scryfallPrintedCollectorLine,
  );
  assert.equal(candidate.groups?.setSymbol, PRINTING_MARK_GROUP_KEY_WITHOUT_REFERENCE);
  const references = { version: "test", byRegion: new Map([["setSymbol", new Map()]]) };
  assert.equal(candidateReference(references, "setSymbol", candidate.groups), null);
});

test("cards without printing marks stay without them", () => {
  const [candidate] = withOriginalSetSymbols(
    [{ ...listReprint, groups: null }],
    scryfallPrintedCollectorLine,
  );
  assert.equal(candidate.groups, null);
});
