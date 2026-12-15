import { useSettingsSections } from "@/hooks/use-settings-sections";
import { renderHook } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const flags: Record<string, boolean> = {};

vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({
  useFeatureFlag: (key: string) => flags[key] === true,
}));
vi.mock("@/features/business/api/use-has-business-tools", () => ({
  useHasBusinessTools: () => false,
}));

beforeEach(() => {
  for (const key of Object.keys(flags)) delete flags[key];
});

test("the old settings pages stay while regrouped settings are off", () => {
  const { result } = renderHook(() => useSettingsSections());
  const paths = result.current.map((section) => section.path);
  expect(paths).toContain("general");
  expect(paths).not.toContain("preferences");
  expect(result.current.find((section) => section.path === "general")?.introKey).toBe("sectionIntros.general");
});

test("regrouped settings list the new pages in group order", () => {
  flags.settingsRegroup = true;
  const { result } = renderHook(() => useSettingsSections());
  const paths = result.current.map((section) => section.path);
  expect(paths).toEqual(expect.arrayContaining(["preferences", "organization", "members", "public-page", "scanning", "sorter"]));
  expect(paths).not.toContain("general");
  expect(paths).not.toContain("profile");
  const groups = result.current.map((section) => section.group);
  const groupStarts = groups.filter((group, index) => groups[index - 1] !== group);
  expect(groupStarts).toEqual([...new Set(groups)]);
});
