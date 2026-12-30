import { ScanOptionsMenu } from "@/features/scanner/components/scan-options-menu";
import { TooltipProvider } from "@/components/ui/tooltip";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/features/cards/api/use-foil-options", () => ({
  useFoilOptions: () => [],
}));
vi.mock("@/features/scanner/api/use-scanned-cards", () => ({
  useScannedCards: () => ({
    forceFoilType: null,
    setForceFoilType: vi.fn(),
    scanCondition: "NM",
    scanCardmarketCondition: null,
    setScanCondition: vi.fn(),
    forceSetCodes: [],
  }),
}));
vi.mock("@/features/scanner/components/forced-set-submenu", () => ({
  ForcedSetSubmenu: () => null,
}));
vi.mock("@/features/scanner/components/scan-language-submenu", () => ({
  ScanLanguageSubmenu: () => null,
}));
vi.mock("@/components/hotkey-hint", () => ({ HotkeyHint: () => null }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));

const onChange = vi.fn();

beforeEach(() => onChange.mockReset());

function renderMenu(duplicatesSetting?: { isAllowed: boolean; onChange: typeof onChange }) {
  render(
    <TooltipProvider>
      <ScanOptionsMenu
        open
        onOpenChange={vi.fn()}
        setSubmenuOpen={false}
        onSetSubmenuOpenChange={vi.fn()}
        duplicatesSetting={duplicatesSetting}
      />
    </TooltipProvider>,
  );
}

it("turns duplicates off from the scan options while hand scanning", async () => {
  renderMenu({ isAllowed: true, onChange });
  const item = await screen.findByRole("menuitemcheckbox", {
    name: /mobileScan.allowDuplicates/,
  });
  expect(item.getAttribute("aria-checked")).toBe("true");
  fireEvent.click(item);
  expect(onChange.mock.calls[0][0]).toBe(false);
});

it("leaves the duplicates setting out when a sorter is connected", () => {
  renderMenu();
  expect(screen.queryByRole("menuitemcheckbox")).toBeNull();
});
