import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

class FakeVisualViewport extends EventTarget {
  height = window.innerHeight;
  offsetTop = 0;
  scale = 1;
}

describe("overlays while the keyboard is open", () => {
  let viewport: FakeVisualViewport;
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    viewport = new FakeVisualViewport();
    vi.stubGlobal("visualViewport", viewport);
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    scrollIntoView.mockReset();
  });

  const resizeViewport = (values: Partial<FakeVisualViewport>) =>
    act(() => {
      Object.assign(viewport, values);
      viewport.dispatchEvent(new Event("resize"));
    });

  const renderDialog = () => {
    render(
      <Dialog open drawerOnMobile={false}>
        <DialogContent>
          <DialogTitle>Correct card</DialogTitle>
          <input aria-label="search" />
        </DialogContent>
      </Dialog>,
    );
    return screen.getByRole("dialog");
  };

  it("fits the dialog into the part of the screen the keyboard leaves visible", () => {
    const dialog = renderDialog();
    act(() => screen.getByLabelText("search").focus());
    resizeViewport({ height: window.innerHeight - 300, offsetTop: 120 });

    expect(dialog).toHaveAttribute("data-keyboard-open");
    expect(dialog.style.getPropertyValue("--keyboard-viewport-top")).toBe("120px");
    expect(dialog.style.getPropertyValue("--keyboard-inset")).toBe("180px");
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });

    resizeViewport({ height: window.innerHeight, offsetTop: 0 });
    expect(dialog).not.toHaveAttribute("data-keyboard-open");
  });

  it("does not mistake pinch zoom for a keyboard", () => {
    const dialog = renderDialog();
    resizeViewport({ height: window.innerHeight / 2, scale: 2 });
    expect(dialog).not.toHaveAttribute("data-keyboard-open");
  });
});
