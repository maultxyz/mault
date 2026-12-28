import { ConditionScaleProvider, useConditionGrades } from "@/hooks/use-condition-scale";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

function gradesFor(scale: "tcgplayer" | "cardmarket") {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ConditionScaleProvider value={scale}>{children}</ConditionScaleProvider>
  );
  return renderHook(() => useConditionGrades(), { wrapper }).result.current;
}

describe("useConditionGrades", () => {
  it("offers the five TCGplayer grades and stores no Cardmarket grade", () => {
    const grades = gradesFor("tcgplayer");
    expect(grades.choices.map((choice) => choice.value)).toEqual(["NM", "LP", "MP", "HP", "DMG"]);
    expect(grades.fieldsOfGrade("LP")).toEqual({ condition: "LP", cardmarketCondition: null });
    expect(grades.gradeOf({ condition: "MP", cardmarketCondition: "LP" })).toBe("MP");
  });

  it("maps Cardmarket LP to US MP and keeps the exact grade", () => {
    const grades = gradesFor("cardmarket");
    expect(grades.choices.map((choice) => choice.value)).toEqual(["MT", "NM", "EX", "GD", "LP", "PL", "PO"]);
    expect(grades.fieldsOfGrade("LP")).toEqual({ condition: "MP", cardmarketCondition: "LP" });
    expect(grades.fieldsOfGrade("EX")).toEqual({ condition: "LP", cardmarketCondition: "EX" });
    expect(grades.gradeOf({ condition: "LP" })).toBe("EX");
    expect(grades.fieldsOfGrade("DMG")).toBeNull();
  });

  it("reads the facet list of the active scale in scale order", () => {
    const facets = {
      conditions: [{ key: "LP", count: 3 }],
      cardmarketConditions: [
        { key: "PO", count: 1 },
        { key: "EX", count: 2 },
      ],
    };
    expect(gradesFor("cardmarket").facetOptions(facets).map((option) => [option.key, option.count])).toEqual([
      ["EX", 2],
      ["PO", 1],
    ]);
    expect(gradesFor("tcgplayer").facetOptions(facets).map((option) => option.key)).toEqual(["LP"]);
  });

  it("labels Cardmarket change history entries on either scale", () => {
    expect(gradesFor("cardmarket").activityLabel("cardmarket:LP")).toBe("condition.cardmarketNames.LP");
    expect(gradesFor("tcgplayer").activityLabel("cardmarket:LP")).toBe("condition.names.MP");
  });
});
