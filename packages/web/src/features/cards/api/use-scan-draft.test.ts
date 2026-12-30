import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ScanDraftOptions } from "@/lib/interfaces/cards";
import { useScanDraft } from "./use-scan-draft";

function renderScanDraft(initialProps: ScanDraftOptions) {
  return renderHook((props: ScanDraftOptions) => useScanDraft(props), {
    initialProps,
  });
}

describe("useScanDraft", () => {
  it("shows the next card's saved foil after saving a change and moving on", async () => {
    const setCardFoilType = vi.fn();
    const setCardCondition = vi.fn();
    const firstCard: ScanDraftOptions = {
      scanId: "scan-a",
      savedFoilType: null,
      savedStamp: null,
      savedCondition: "NM",
      savedCardmarketCondition: null,
      savedLanguage: "en",
      savedAcquisitionCost: null,
      setCardFoilType,
      setCardStamp: vi.fn(),
      setCardCondition,
      setCardLanguage: vi.fn(),
      setCardAcquisitionCost: vi.fn(),
    };
    const { result, rerender } = renderScanDraft(firstCard);

    act(() => result.current.setFoilType("Foil"));
    await act(async () => result.current.save());
    expect(setCardFoilType).toHaveBeenCalledWith("scan-a", "Foil");

    rerender({ ...firstCard, scanId: "scan-b" });
    await waitFor(() => expect(result.current.foilType).toBeNull());

    act(() => result.current.setFoilType("Foil"));
    await act(async () => result.current.save());
    expect(setCardFoilType).toHaveBeenLastCalledWith("scan-b", "Foil");
  });

  it("keeps the next card's saved foil when it opens before the save finishes", async () => {
    const setCardFoilType = vi.fn();
    const firstCard: ScanDraftOptions = {
      scanId: "scan-a",
      savedFoilType: null,
      savedStamp: null,
      savedCondition: "NM",
      savedCardmarketCondition: null,
      savedLanguage: "en",
      savedAcquisitionCost: null,
      setCardFoilType,
      setCardStamp: vi.fn(),
      setCardCondition: vi.fn(),
      setCardLanguage: vi.fn(),
      setCardAcquisitionCost: vi.fn(),
    };
    const { result, rerender } = renderScanDraft(firstCard);
    const moveOn = vi.fn();

    act(() => result.current.setFoilType("Foil"));
    await act(async () => {
      result.current.runAfterCommit(moveOn);
      rerender({ ...firstCard, scanId: "scan-b" });
    });

    await waitFor(() =>
      expect(setCardFoilType).toHaveBeenCalledWith("scan-a", "Foil"),
    );
    expect(result.current.foilType).toBeNull();
    expect(result.current.isDirty).toBe(false);
    expect(moveOn).not.toHaveBeenCalled();
  });

  it("drops an unsaved change when moving to another card", async () => {
    const options: ScanDraftOptions = {
      scanId: "scan-a",
      savedFoilType: null,
      savedStamp: null,
      savedCondition: "NM",
      savedCardmarketCondition: null,
      savedLanguage: "en",
      savedAcquisitionCost: null,
      setCardFoilType: vi.fn(),
      setCardStamp: vi.fn(),
      setCardCondition: vi.fn(),
      setCardLanguage: vi.fn(),
      setCardAcquisitionCost: vi.fn(),
    };
    const { result, rerender } = renderScanDraft(options);

    act(() => result.current.setFoilType("Foil"));
    rerender({ ...options, scanId: "scan-b" });

    await waitFor(() => expect(result.current.foilType).toBeNull());
    expect(result.current.isDirty).toBe(false);
  });

  it("saves a change back to the saved value after an earlier save on the same card", async () => {
    const setCardFoilType = vi.fn();
    const { result } = renderScanDraft({
      scanId: "scan-a",
      savedFoilType: null,
      savedStamp: null,
      savedCondition: "NM",
      savedCardmarketCondition: null,
      savedLanguage: "en",
      savedAcquisitionCost: null,
      setCardFoilType,
      setCardStamp: vi.fn(),
      setCardCondition: vi.fn(),
      setCardLanguage: vi.fn(),
      setCardAcquisitionCost: vi.fn(),
    });

    act(() => result.current.setFoilType("Foil"));
    await act(async () => result.current.save());
    act(() => result.current.setFoilType(null));
    await act(async () => result.current.save());

    expect(setCardFoilType).toHaveBeenLastCalledWith("scan-a", null);
  });

  it("discards an unsaved condition change", async () => {
    const setCardCondition = vi.fn();
    const { result } = renderScanDraft({
      scanId: "scan-a",
      savedFoilType: null,
      savedStamp: null,
      savedCondition: "NM",
      savedCardmarketCondition: null,
      savedLanguage: "en",
      savedAcquisitionCost: null,
      setCardFoilType: vi.fn(),
      setCardStamp: vi.fn(),
      setCardCondition,
      setCardLanguage: vi.fn(),
      setCardAcquisitionCost: vi.fn(),
    });

    act(() => result.current.setCondition("LP"));
    expect(result.current.isDirty).toBe(true);
    act(() => result.current.discard());

    await waitFor(() => expect(result.current.condition).toBe("NM"));
    expect(result.current.isDirty).toBe(false);
    expect(setCardCondition).not.toHaveBeenCalled();
  });

  it("saves only the language when only the language changed", async () => {
    const setCardFoilType = vi.fn();
    const setCardCondition = vi.fn();
    const setCardLanguage = vi.fn();
    const { result } = renderScanDraft({
      scanId: "scan-a",
      savedFoilType: null,
      savedStamp: null,
      savedCondition: "NM",
      savedCardmarketCondition: null,
      savedLanguage: "en",
      savedAcquisitionCost: null,
      setCardFoilType,
      setCardStamp: vi.fn(),
      setCardCondition,
      setCardLanguage,
      setCardAcquisitionCost: vi.fn(),
    });

    act(() => result.current.setLanguage("ja"));
    await act(async () => result.current.save());

    expect(setCardLanguage).toHaveBeenCalledWith("scan-a", "ja");
    expect(setCardFoilType).not.toHaveBeenCalled();
    expect(setCardCondition).not.toHaveBeenCalled();
  });

  it("saves a new price paid and clears it when the field is emptied", async () => {
    const setCardAcquisitionCost = vi.fn();
    const setCardLanguage = vi.fn();
    const { result } = renderScanDraft({
      scanId: "scan-a",
      savedFoilType: null,
      savedStamp: null,
      savedCondition: "NM",
      savedCardmarketCondition: null,
      savedLanguage: "en",
      savedAcquisitionCost: 2.5,
      setCardFoilType: vi.fn(),
      setCardStamp: vi.fn(),
      setCardCondition: vi.fn(),
      setCardLanguage,
      setCardAcquisitionCost,
    });

    act(() => result.current.setAcquisitionCost(4));
    await act(async () => result.current.save());
    expect(setCardAcquisitionCost).toHaveBeenCalledWith("scan-a", 4);
    expect(setCardLanguage).not.toHaveBeenCalled();

    act(() => result.current.setAcquisitionCost(Number.NaN));
    await act(async () => result.current.save());
    expect(setCardAcquisitionCost).toHaveBeenLastCalledWith("scan-a", null);
  });
});
