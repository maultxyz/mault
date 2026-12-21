import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parseSorterConnectLink,
  parseSorterHardwareId,
  sorterHardwareIdFromManufacturerData,
} from "@magic-vault/shared";

function manufacturerData(companyId: number, text: string): Uint8Array {
  return Uint8Array.from([companyId & 0xff, companyId >> 8, ...Array.from(text, (char) => char.charCodeAt(0))]);
}

test("the screen's QR link gives the sorter's hardware id", () => {
  assert.equal(parseSorterConnectLink("mault://sorter?connect=F757AC"), "F757AC");
  assert.equal(parseSorterConnectLink(" mault://sorter?connect=f757ac\n"), "F757AC");
});

test("other links and malformed ids are not sorter links", () => {
  assert.equal(parseSorterConnectLink("https://mault.xyz/s/abc"), null);
  assert.equal(parseSorterConnectLink("mault://sorter?connect=F757A"), null);
  assert.equal(parseSorterConnectLink("mault://sorter?connect=F757ACX"), null);
  assert.equal(parseSorterConnectLink("mault://sorter?connect=G757AC"), null);
  assert.equal(parseSorterHardwareId(""), null);
});

test("the advertisement's manufacturer data gives the hardware id", () => {
  assert.equal(sorterHardwareIdFromManufacturerData(manufacturerData(0xffff, "F757AC")), "F757AC");
});

test("manufacturer data from another company or of another length is ignored", () => {
  assert.equal(sorterHardwareIdFromManufacturerData(manufacturerData(0x004c, "F757AC")), null);
  assert.equal(sorterHardwareIdFromManufacturerData(manufacturerData(0xffff, "F757A")), null);
  assert.equal(sorterHardwareIdFromManufacturerData(new Uint8Array()), null);
});
