import assert from "node:assert/strict";
import { test } from "node:test";
import { ORG_PROFILE_CONTACT_PHONE_PATTERN, formatPhoneNumber } from "@magic-vault/shared";

test("phone numbers are formatted for the shop's country", () => {
  assert.equal(formatPhoneNumber("3125550199", "en-US"), "(312) 555-0199");
  assert.equal(formatPhoneNumber("312.555.0199", "en"), "(312) 555-0199");
  assert.equal(formatPhoneNumber("0123456789", "fr"), "01 23 45 67 89");
  assert.equal(formatPhoneNumber("030901820", "de-DE"), "030 901820");
  assert.equal(formatPhoneNumber("02079460958", "en-GB"), "020 7946 0958");
});

test("numbers with a country code keep it whatever the locale", () => {
  assert.equal(formatPhoneNumber("+13125550199", "de"), "+1 312 555 0199");
  assert.equal(formatPhoneNumber("+33123456789", "en-US"), "+33 1 23 45 67 89");
});

test("numbers that can't be formatted stay as typed", () => {
  assert.equal(formatPhoneNumber(" 12345 ", "en-US"), "12345");
  assert.equal(formatPhoneNumber("", "en-US"), "");
});

test("formatted numbers still pass validation and format to themselves", () => {
  for (const [number, locale] of [["3125550199", "en-US"], ["+4930901820", "de"], ["0123456789", "fr"]]) {
    const formatted = formatPhoneNumber(number, locale);
    assert.match(formatted, ORG_PROFILE_CONTACT_PHONE_PATTERN);
    assert.equal(formatPhoneNumber(formatted, locale), formatted);
  }
});
