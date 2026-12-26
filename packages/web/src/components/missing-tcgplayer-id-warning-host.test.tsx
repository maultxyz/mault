import { MissingTcgplayerIdWarningHost } from "@/components/missing-tcgplayer-id-warning-host";
import { useMissingTcgplayerIdWarning } from "@/features/cards/api/use-missing-tcgplayer-id-warning";
import { downloadBlob } from "@/lib/download";
import { allExportAdapters } from "@magic-vault/shared";
import { fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ isEnabled: true }));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) => (values?.count === undefined ? key : `${key} ${values.count}`),
  }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => state.isEnabled }));
vi.mock("@/lib/download", () => ({ downloadBlob: vi.fn() }));

const tcgplayer = allExportAdapters.find((adapter) => adapter.key === "tcgplayer")!;
const headers = tcgplayer.headers({ isMtg: true, fieldDefinitions: [] }).join(",");
const matchedRow = "123,Magic,Wilds of Eldraine,Food,11,Token,Near Mint,1,0.10";
const unmatchedRow = ",Magic,Wilds of Eldraine,Rat,7,Token,Near Mint Foil,2,";
const csvOf = (...rows: string[]) => ({ text: async () => [headers, ...rows].join("\n") }) as Blob;

function startWarning(csv: Blob) {
  const { result } = renderHook(() => useMissingTcgplayerIdWarning());
  const onFinished = vi.fn();
  void result.current(tcgplayer, csv, "My Foils").then(onFinished);
  return onFinished;
}

describe("MissingTcgplayerIdWarningHost", () => {
  beforeEach(() => {
    state.isEnabled = true;
    vi.mocked(downloadBlob).mockClear();
  });

  it("lists the cards without an ID and continues once closed", async () => {
    render(<MissingTcgplayerIdWarningHost />);
    const onFinished = startWarning(csvOf(matchedRow, unmatchedRow));
    expect(await screen.findByText("missingTcgplayerIds.title 2")).toBeInTheDocument();
    expect(screen.getByText("Rat")).toBeInTheDocument();
    expect(screen.queryByText("Food")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "missingTcgplayerIds.downloadList" }));
    expect(vi.mocked(downloadBlob).mock.calls[0]?.[1]).toMatch(/missing-tcgplayer-ids-.*-my-foils\.csv$/);
    expect(onFinished).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "missingTcgplayerIds.done" }));
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("shows nothing when every card has an ID", async () => {
    render(<MissingTcgplayerIdWarningHost />);
    const onFinished = startWarning(csvOf(matchedRow));
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows nothing while the flag is off", async () => {
    state.isEnabled = false;
    render(<MissingTcgplayerIdWarningHost />);
    const onFinished = startWarning(csvOf(unmatchedRow));
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
