import { ADMIN_SECTIONS } from "@/lib/constants/admin";
import { CALIBRATION_SECTIONS } from "@/lib/constants/calibration";
import { REGROUPED_SETTINGS_SECTIONS, SETTINGS_SECTIONS } from "@/lib/constants/settings";
import { SETTINGS_SEARCH_DEFINITIONS } from "@/lib/constants/settings-search";
import { buildSettingsSearchEntries, canSearchSettingsIn } from "@/lib/settings-search-entries";
import type { SettingsSearchPage } from "@/lib/interfaces/settings-search";
import { rankSettingsSearchEntries } from "@magic-vault/shared";
import { IconScan } from "@tabler/icons-react";
import { describe, expect, it } from "vitest";

const localeModules = import.meta.glob<{ default: Record<string, unknown> }>("../locales/*/*.json", { eager: true });

function textFor(language: string, key: string): unknown {
  const [namespace, path] = key.split(":");
  return path
    .split(".")
    .reduce<unknown>(
      (value, part) => (value as Record<string, unknown> | undefined)?.[part],
      localeModules[`../locales/${language}/${namespace}.json`]?.default,
    );
}

const pagesOf = (sections: readonly { path: string }[]): SettingsSearchPage[] =>
  sections.map(({ path }) => ({
    path,
    to: `/app/settings/${path}`,
    icon: IconScan,
    label: path,
    description: "",
  }));

const entriesFor = (sections: readonly { path: string }[], usesRegroupedSettings: boolean, page?: string) =>
  buildSettingsSearchEntries({
    scope: { area: "settings", page },
    pages: pagesOf(sections),
    definitions: SETTINGS_SEARCH_DEFINITIONS,
    usesRegroupedSettings,
    translate: (key) => String(textFor("en", key) ?? ""),
    isShown: () => true,
  });

describe("settings search", () => {
  it.each(["en", "de", "fr"])("has every text it lists in %s", (language) => {
    const missing = SETTINGS_SEARCH_DEFINITIONS.flatMap((definition) => [
      definition.headingKey,
      ...(definition.tabLabelKey ? [definition.tabLabelKey] : []),
      ...(definition.textKeys ?? []),
    ]).filter((key) => typeof textFor(language, key) !== "string");
    expect(missing).toEqual([]);
  });

  it("only points at pages that exist, with settings grouped or not", () => {
    const paths = {
      settings: REGROUPED_SETTINGS_SECTIONS.map((section) => section.path as string),
      sorter: CALIBRATION_SECTIONS.map(({ section }) => section as string),
      admin: ADMIN_SECTIONS.map((section) => section.path as string),
    };
    const ungroupedPaths = SETTINGS_SECTIONS.map((section) => section.path as string);
    for (const { area, page, ungroupedPage } of SETTINGS_SEARCH_DEFINITIONS) {
      expect(paths[area]).toContain(page);
      if (area === "settings") expect(ungroupedPaths).toContain(ungroupedPage ?? page);
    }
  });

  it("opens the tab a setting is on, or its old page while settings aren't regrouped", () => {
    const [grouped] = rankSettingsSearchEntries(entriesFor(REGROUPED_SETTINGS_SECTIONS, true), "blocked people");
    expect(grouped.to).toBe("/app/settings/public-page?tab=guests");
    const [ungrouped] = rankSettingsSearchEntries(entriesFor(SETTINGS_SECTIONS, false), "blocked people");
    expect(ungrouped.to).toBe("/app/settings/organization");
  });

  it("finds a setting by the name of its switch and ignores accents", () => {
    const entries = entriesFor(REGROUPED_SETTINGS_SECTIONS, true);
    expect(rankSettingsSearchEntries(entries, "higher accuracy")[0].title).toBe("Text recognition (OCR)");
    const accented = [{ title: "Qualité", context: "", otherTexts: [] }];
    expect(rankSettingsSearchEntries(accented, "qualite")).toEqual(accented);
    expect(rankSettingsSearchEntries(entries, "  ")).toEqual([]);
  });

  it("only finds settings on the page it is on", () => {
    const onScanning = entriesFor(REGROUPED_SETTINGS_SECTIONS, true, "scanning");
    expect(rankSettingsSearchEntries(onScanning, "foil").map((entry) => entry.title)).toEqual(["Foil detection"]);
    expect(rankSettingsSearchEntries(onScanning, "blocked people")).toEqual([]);
    expect(onScanning.every((entry) => entry.to.startsWith("/app/settings/scanning"))).toBe(true);
  });

  it("is left out of pages without several settings to look through", () => {
    expect(canSearchSettingsIn({ area: "settings", page: "scanning" }, true)).toBe(true);
    expect(canSearchSettingsIn({ area: "settings", page: "billing" }, true)).toBe(false);
    expect(canSearchSettingsIn({ area: "settings" }, true)).toBe(true);
  });

  it("puts matches in the name before matches in the explanation", () => {
    const entries = [
      { title: "Photos", context: "", otherTexts: ["Not for foil cards"] },
      { title: "Check foil", context: "", otherTexts: [] },
      { title: "Foil detection", context: "", otherTexts: [] },
    ];
    expect(rankSettingsSearchEntries(entries, "foil").map((entry) => entry.title)).toEqual([
      "Foil detection",
      "Check foil",
      "Photos",
    ]);
  });
});
