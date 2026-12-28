import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  activeHotkeySequences,
  isCharacterKeyHotkey,
  isHotkeyActive,
  registerHotkeys,
  withoutCharacterKeyHotkeys,
} from "@/lib/hotkeys";
import { HOTKEYS } from "@/lib/constants/hotkeys";
import { setSingleKeyHotkeysEnabled } from "@/lib/single-key-hotkeys-store";
import type { HotkeyHandlers, HotkeyId } from "@/lib/interfaces/hotkeys";

describe("isCharacterKeyHotkey", () => {
  it("treats letters, digits, punctuation and space as character keys", () => {
    expect(isCharacterKeyHotkey("scanNow")).toBe(true);
    expect(isCharacterKeyHotkey("cardConditionNM")).toBe(true);
    expect(isCharacterKeyHotkey("showShortcuts")).toBe(true);
    expect(isCharacterKeyHotkey("focusSearch")).toBe(true);
    expect(isCharacterKeyHotkey("scanPauseResume")).toBe(true);
  });

  it("treats shift combinations and letter sequences as character keys", () => {
    expect(isCharacterKeyHotkey("scanEmergencyStop")).toBe(true);
    expect(isCharacterKeyHotkey("goScanner")).toBe(true);
    expect(isCharacterKeyHotkey("goSettings")).toBe(true);
  });

  it("keeps modifier combinations and named keys", () => {
    expect(isCharacterKeyHotkey("save")).toBe(false);
    expect(isCharacterKeyHotkey("cardClose")).toBe(false);
    expect(isCharacterKeyHotkey("cardPrevious")).toBe(false);
    expect(isCharacterKeyHotkey("reviewNextMatch")).toBe(false);
    expect(isCharacterKeyHotkey("reviewAccept")).toBe(false);
    expect(isCharacterKeyHotkey("cardRemove")).toBe(false);
  });
});

describe("isHotkeyActive", () => {
  it("keeps every hotkey active while single-key shortcuts are on", () => {
    expect(isHotkeyActive("scanNow", true)).toBe(true);
    expect(isHotkeyActive("goScanner", true)).toBe(true);
    expect(isHotkeyActive("save", true)).toBe(true);
  });

  it("deactivates only character key hotkeys while single-key shortcuts are off", () => {
    expect(isHotkeyActive("scanNow", false)).toBe(false);
    expect(isHotkeyActive("focusSearch", false)).toBe(false);
    expect(isHotkeyActive("goScanner", false)).toBe(false);
    expect(isHotkeyActive("save", false)).toBe(true);
    expect(isHotkeyActive("clearSelection", false)).toBe(true);
    expect(isHotkeyActive("cardNext", false)).toBe(true);
  });
});

describe("withoutCharacterKeyHotkeys", () => {
  it("drops only the character key handlers", () => {
    const handler = () => {};
    const handlers: HotkeyHandlers = {
      showShortcuts: handler,
      goCollections: handler,
      scanCycleFoil: handler,
      save: handler,
      clearSelection: handler,
      cardNext: handler,
    };
    expect(Object.keys(withoutCharacterKeyHotkeys(handlers)).sort()).toEqual([
      "cardNext",
      "clearSelection",
      "save",
    ]);
  });
});

describe("registerHotkeys", () => {
  it("ignores keydown events without a key, like autofill picks", () => {
    const handler = vi.fn();
    const unregister = registerHotkeys({
      priority: 0,
      isEnabled: () => true,
      getHandlers: () => ({ scanNow: handler }),
    });
    const listenerErrors: unknown[] = [];
    const recordError = (event: ErrorEvent) => {
      event.preventDefault();
      listenerErrors.push(event.error);
    };
    window.addEventListener("error", recordError);
    try {
      document.dispatchEvent(new Event("keydown"));
      expect(listenerErrors).toEqual([]);
      expect(handler).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener("error", recordError);
      unregister();
    }
  });
});

describe("alternative keys and focused controls", () => {
  const pickNext = vi.fn();
  const pickToggle = vi.fn();
  let unregister = () => {};

  beforeEach(() => {
    pickNext.mockReset();
    pickToggle.mockReset();
    unregister = registerHotkeys({
      priority: 0,
      isEnabled: () => true,
      getHandlers: () => ({ pickNext, pickToggle }),
    });
  });
  afterEach(() => {
    unregister();
    document.body.replaceChildren();
    setSingleKeyHotkeysEnabled(true);
  });

  const press = (key: string, target: EventTarget = document) =>
    target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  const addButton = () => {
    const button = document.createElement("button");
    document.body.append(button);
    return button;
  };

  it("moves on J alone and on the down arrow alone", () => {
    press("j");
    expect(pickNext).toHaveBeenCalledTimes(1);
    press("ArrowDown");
    expect(pickNext).toHaveBeenCalledTimes(2);
  });

  it("keeps the arrow but drops the letter while single-key shortcuts are off", () => {
    setSingleKeyHotkeysEnabled(false);
    press("j");
    expect(pickNext).not.toHaveBeenCalled();
    press("ArrowDown");
    expect(pickNext).toHaveBeenCalledTimes(1);
    expect(activeHotkeySequences("pickNext", false)).toEqual([[{ key: "arrowdown" }]]);
  });

  it("lets Space press a button reached with the keyboard", () => {
    const button = addButton();
    press("Tab", button);
    expect(press(" ", button)).toBe(true);
    expect(pickToggle).not.toHaveBeenCalled();
  });

  it("keeps Space as a shortcut after a button was clicked", () => {
    const button = addButton();
    button.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    press(" ", button);
    expect(pickToggle).toHaveBeenCalledTimes(1);
  });
});

describe("HOTKEYS", () => {
  it("never gives an always-on shortcut the same keys as another shortcut", () => {
    const comboText = (id: HotkeyId) => JSON.stringify(HOTKEYS[id].keys);
    const ids = Object.keys(HOTKEYS) as HotkeyId[];
    const selectionHotkeysOffWhileCardIsOpen: HotkeyId[] = ["clearSelection", "deleteSelection"];
    const clashes = ids
      .filter(
        (id) => HOTKEYS[id].group === "general" && !selectionHotkeysOffWhileCardIsOpen.includes(id),
      )
      .flatMap((generalId) =>
        ids
          .filter((otherId) => otherId !== generalId && comboText(otherId) === comboText(generalId))
          .map((otherId) => `${generalId} and ${otherId}`),
      );
    expect(clashes).toEqual([]);
  });
});
