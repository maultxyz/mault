import {
  HOTKEY_APPLE_PLATFORM_PATTERN,
  HOTKEY_BLOCKING_OVERLAY_SELECTOR,
  HOTKEY_CONTROL_ACTIVATION_KEYS,
  HOTKEY_IGNORED_TARGET_SELECTOR,
  HOTKEY_CONTROL_SELECTOR,
  HOTKEY_SEQUENCE_TIMEOUT_MS,
  HOTKEYS,
} from "@/lib/constants/hotkeys";
import type {
  HotkeyCombo,
  HotkeyHandlers,
  HotkeyId,
  HotkeyRegistration,
} from "@/lib/interfaces/hotkeys";
import { areSingleKeyHotkeysEnabled } from "@/lib/single-key-hotkeys-store";

const registrations = new Set<HotkeyRegistration>();
let isFocusFromPointer = false;
let pendingCombo: { combo: HotkeyCombo; at: number } | null = null;

function toCombo(event: KeyboardEvent): HotkeyCombo {
  return {
    key: event.key.toLowerCase(),
    shift: event.shiftKey,
    mod: event.ctrlKey || event.metaKey,
  };
}

export function isApplePlatform() {
  return HOTKEY_APPLE_PLATFORM_PATTERN.test(
    navigator.platform || navigator.userAgent,
  );
}

function comboMatches(expected: HotkeyCombo, actual: HotkeyCombo) {
  if (expected.key.toLowerCase() !== actual.key) return false;
  if (!!expected.mod !== !!actual.mod) return false;
  const isLetter = /^[a-z]$/.test(actual.key);
  return !isLetter || !!expected.shift === !!actual.shift;
}

function sequenceMatches(expected: HotkeyCombo[], actual: HotkeyCombo[]) {
  return (
    expected.length === actual.length &&
    expected.every((combo, i) => comboMatches(combo, actual[i]))
  );
}

function isCharacterKeySequence(sequence: HotkeyCombo[]) {
  return sequence.every((combo) => !combo.mod && combo.key.length === 1);
}

function hotkeySequences(id: HotkeyId): HotkeyCombo[][] {
  const { keys, alternativeKeys = [] } = HOTKEYS[id];
  return [keys, ...alternativeKeys.map((combo) => [combo])];
}

export function activeHotkeySequences(
  id: HotkeyId,
  singleKeyHotkeysEnabled: boolean,
): HotkeyCombo[][] {
  const sequences = hotkeySequences(id);
  return singleKeyHotkeysEnabled
    ? sequences
    : sequences.filter((sequence) => !isCharacterKeySequence(sequence));
}

export function shownHotkeySequences(
  id: HotkeyId,
  singleKeyHotkeysEnabled: boolean,
): HotkeyCombo[][] {
  const active = activeHotkeySequences(id, singleKeyHotkeysEnabled);
  return active.length > 0 ? active : hotkeySequences(id);
}

function findHandler(sequence: HotkeyCombo[], isInTextField = false) {
  const singleKeyHotkeysEnabled = areSingleKeyHotkeysEnabled();
  let best: { handler: () => void; priority: number } | null = null;
  for (const registration of registrations) {
    if (!registration.isEnabled()) continue;
    if (best && registration.priority <= best.priority) continue;
    const handlers = registration.getHandlers();
    for (const [id, handler] of Object.entries(handlers)) {
      const definition = HOTKEYS[id as HotkeyId];
      if (
        handler !== undefined &&
        !(isInTextField && definition.ignoredInTextFields) &&
        activeHotkeySequences(id as HotkeyId, singleKeyHotkeysEnabled).some(
          (keys) => sequenceMatches(keys, sequence),
        )
      ) {
        best = { handler, priority: registration.priority };
        break;
      }
    }
  }
  return best?.handler ?? null;
}

function startsAnySequence(combo: HotkeyCombo) {
  for (const registration of registrations) {
    if (!registration.isEnabled()) continue;
    for (const [id, handler] of Object.entries(registration.getHandlers())) {
      const keys = HOTKEYS[id as HotkeyId].keys;
      if (
        handler !== undefined &&
        keys.length > 1 &&
        comboMatches(keys[0], combo)
      ) {
        return true;
      }
    }
  }
  return false;
}

export function isCharacterKeyHotkey(id: HotkeyId) {
  return hotkeySequences(id).every(isCharacterKeySequence);
}

export function isHotkeyActive(
  id: HotkeyId,
  singleKeyHotkeysEnabled: boolean,
) {
  return singleKeyHotkeysEnabled || !isCharacterKeyHotkey(id);
}

export function withoutCharacterKeyHotkeys(
  handlers: HotkeyHandlers,
): HotkeyHandlers {
  return Object.fromEntries(
    Object.entries(handlers).filter(
      ([id]) => !isCharacterKeyHotkey(id as HotkeyId),
    ),
  );
}

function isIgnoredTarget(target: EventTarget | null) {
  return (
    target instanceof Element &&
    (target.closest(HOTKEY_IGNORED_TARGET_SELECTOR) !== null ||
      (target instanceof HTMLElement && target.isContentEditable))
  );
}

function activatesFocusedControl(event: KeyboardEvent, combo: HotkeyCombo) {
  return (
    !isFocusFromPointer &&
    !combo.mod &&
    HOTKEY_CONTROL_ACTIVATION_KEYS.includes(combo.key) &&
    event.target instanceof Element &&
    event.target.closest(HOTKEY_CONTROL_SELECTOR) !== null
  );
}

function handlePointerDown() {
  isFocusFromPointer = true;
}

function handleKeyDown(event: KeyboardEvent) {
  if (typeof event.key !== "string") return;
  if (event.key === "Tab") isFocusFromPointer = false;
  if (event.defaultPrevented || event.repeat || event.isComposing) return;
  if (event.altKey) return;
  const combo = toCombo(event);
  const isInTextField = isIgnoredTarget(event.target);
  if (!combo.mod && isInTextField) return;
  if (activatesFocusedControl(event, combo)) return;
  if (document.querySelector(HOTKEY_BLOCKING_OVERLAY_SELECTOR)) return;

  const previous =
    pendingCombo && Date.now() - pendingCombo.at < HOTKEY_SEQUENCE_TIMEOUT_MS
      ? pendingCombo.combo
      : null;
  pendingCombo = null;

  const handler =
    (previous && findHandler([previous, combo], isInTextField)) ??
    findHandler([combo], isInTextField);
  if (handler) {
    event.preventDefault();
    handler();
    return;
  }

  if (startsAnySequence(combo)) {
    event.preventDefault();
    pendingCombo = { combo, at: Date.now() };
  }
}

export function registerHotkeys(registration: HotkeyRegistration) {
  if (registrations.size === 0) {
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown, true);
  }
  registrations.add(registration);
  return () => {
    registrations.delete(registration);
    if (registrations.size === 0) {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown, true);
      isFocusFromPointer = false;
      pendingCombo = null;
    }
  };
}

export function focusHotkeySearch(selector: string) {
  const inputs = document.querySelectorAll<HTMLInputElement>(selector);
  const visible = Array.from(inputs).find(
    (input) => input.offsetParent !== null && !input.disabled,
  );
  if (!visible) return false;
  visible.focus();
  visible.select();
  return true;
}
