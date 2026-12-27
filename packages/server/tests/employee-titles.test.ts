import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_BUSINESS_PERMISSIONS,
  employeeTitleNameTaken,
  employeeTitleOf,
  NEW_EMPLOYEE_TITLE_PERMISSIONS,
  toEmployeeTitleSettings,
  withEmployeeTitleSaved,
  withoutEmployeeTitle,
} from "@magic-vault/shared";

const everyone = new Set(["ana", "ben", "cho"]);
const manager = {
  name: "Manager",
  permissions: { viewCosts: true, acceptIntake: true, fulfilOrders: true, viewActivity: false },
  memberUserIds: ["ana"],
};
const trainee = { name: "Trainee", permissions: NEW_EMPLOYEE_TITLE_PERMISSIONS, memberUserIds: ["ben"] };

const twoTitles = () =>
  withEmployeeTitleSaved(
    withEmployeeTitleSaved(toEmployeeTitleSettings(null), "m", manager, everyone),
    "t",
    trainee,
    everyone,
  );

test("each person gets the permissions of their own title", () => {
  const settings = twoTitles();
  assert.equal(employeeTitleOf(settings, "ana")?.permissions.viewCosts, true);
  assert.equal(employeeTitleOf(settings, "ben")?.permissions.fulfilOrders, false);
  assert.equal(employeeTitleOf(settings, "cho"), null);
});

test("saving a title moves people into it and takes others out", () => {
  const settings = withEmployeeTitleSaved(twoTitles(), "m", { ...manager, memberUserIds: ["ben"] }, everyone);
  assert.deepEqual(settings.titleGuidByUserId, { ben: "m" });
  assert.deepEqual(
    settings.titles.map((title) => title.name),
    ["Manager", "Trainee"],
  );
});

test("people who are no longer plain members are ignored and dropped", () => {
  const settings = withEmployeeTitleSaved(
    twoTitles(),
    "t",
    { ...trainee, memberUserIds: ["ben", "stranger"] },
    new Set(["ben"]),
  );
  assert.deepEqual(settings.titleGuidByUserId, { ben: "t" });
});

test("deleting a title sends its people back to the member permissions", () => {
  const settings = withoutEmployeeTitle(twoTitles(), "m");
  assert.equal(employeeTitleOf(settings, "ana"), null);
  assert.equal(employeeTitleOf(settings, "ben")?.name, "Trainee");
});

test("names are unique whatever their case, except for the title itself", () => {
  const { titles } = twoTitles();
  assert.equal(employeeTitleNameTaken(titles, " manager ", null), true);
  assert.equal(employeeTitleNameTaken(titles, "manager", "m"), false);
});

test("stored titles missing a permission fall back to its default", () => {
  const settings = toEmployeeTitleSettings({ titles: [{ guid: "x", name: "Old", permissions: {} }] });
  assert.deepEqual(settings.titles[0].permissions, DEFAULT_BUSINESS_PERMISSIONS);
});
