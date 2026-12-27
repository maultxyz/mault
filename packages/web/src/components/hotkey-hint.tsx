import { Kbd } from "@/components/ui/kbd";
import {
  HOTKEY_APPLE_MOD_LABEL,
  HOTKEY_KEY_LABEL_KEYS,
} from "@/lib/constants/hotkeys";
import { isApplePlatform, isHotkeyActive, shownHotkeySequences } from "@/lib/hotkeys";
import type { HotkeyCombo, HotkeyHintProps } from "@/lib/interfaces/hotkeys";
import { useSingleKeyHotkeysEnabled } from "@/lib/single-key-hotkeys-store";
import { cn } from "@/lib/utils";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";

function useComboLabel() {
  const { t } = useTranslation("common");
  return (combo: HotkeyCombo) => {
    const labelKey = HOTKEY_KEY_LABEL_KEYS[combo.key];
    const key = labelKey ? t(labelKey) : combo.key.toUpperCase();
    const withShift = combo.shift ? `${t("hotkeys.keys.shift")} ${key}` : key;
    if (!combo.mod) return withShift;
    const mod = isApplePlatform()
      ? HOTKEY_APPLE_MOD_LABEL
      : t("hotkeys.keys.ctrl");
    return `${mod} ${withShift}`;
  };
}

export function HotkeyHint({
  id,
  className,
  showWhenInactive = false,
}: HotkeyHintProps) {
  const { t } = useTranslation("common");
  const comboLabel = useComboLabel();
  const singleKeyHotkeysEnabled = useSingleKeyHotkeysEnabled();
  const sequences = shownHotkeySequences(id, singleKeyHotkeysEnabled);

  if (!showWhenInactive && !isHotkeyActive(id, singleKeyHotkeysEnabled)) {
    return null;
  }

  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      {sequences.map((sequence, sequenceIndex) => (
        <Fragment key={sequenceIndex}>
          {sequenceIndex > 0 && (
            <span className="text-2xs opacity-70">{t("hotkeys.or")}</span>
          )}
          {sequence.map((combo, comboIndex) => (
            <Fragment key={comboIndex}>
              {comboIndex > 0 && (
                <span className="text-2xs opacity-70">{t("hotkeys.then")}</span>
              )}
              <Kbd>{comboLabel(combo)}</Kbd>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </span>
  );
}
