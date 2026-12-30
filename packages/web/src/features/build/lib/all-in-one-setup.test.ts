import { parseBuildSetup, writeBuildSetup } from "@/features/build/api/use-build-setup";
import { visibleBomGroups } from "@/features/build/lib/bom-parts";
import { describe, expect, it } from "vitest";

const partKeys = (usesAllInOneBoard: boolean) =>
  visibleBomGroups("esp32", "breakout", usesAllInOneBoard).flatMap((group) => group.rows.map((row) => row.key));

describe("all-in-one kit setup", () => {
  it("keeps existing links on the original kit", () => {
    expect(parseBuildSetup("")).toMatchObject({ usingKit: true, kitType: "original", moduleCount: 3 });
    expect(parseBuildSetup("?modules=5")).toMatchObject({ usingKit: false, kitType: "original", moduleCount: 5 });
  });

  it("round-trips the all-in-one board and lets it take more modules", () => {
    const setup = { ...parseBuildSetup("?kitType=allInOne"), moduleCount: 5 };
    expect(parseBuildSetup(writeBuildSetup("", setup))).toEqual(setup);
    expect(setup).toMatchObject({ usingKit: true, kitType: "allInOne" });
  });

  it("forgets the kit type when sourcing parts yourself", () => {
    const search = writeBuildSetup("?kitType=allInOne", { ...parseBuildSetup("?kitType=allInOne"), usingKit: false });
    expect(search).not.toContain("kitType");
    expect(parseBuildSetup(search)).toMatchObject({ usingKit: false, kitType: "original" });
  });

  it("swaps the parts the all-in-one board replaces", () => {
    const replaced = ["esp32-with-breakout", "pca9685", "barrel-jack", "hookup-wire", "wago-connectors", "dupont-connectors", "dupont-crimper"];
    expect(partKeys(false)).toEqual(expect.arrayContaining(replaced));
    expect(partKeys(false)).not.toContain("all-in-one-board");
    expect(partKeys(true).filter((key) => replaced.includes(key))).toEqual([]);
    expect(partKeys(true)).toEqual(expect.arrayContaining(["all-in-one-board", "board", "psu"]));
  });
});
