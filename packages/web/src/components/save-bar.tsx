import { HotkeyHint } from "@/components/hotkey-hint";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_SAVE_BAR_CLASS } from "@/lib/constants/nav";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useSaveBarClearance } from "@/hooks/use-save-bar-clearance";
import { cn } from "@/lib/utils";
import { IconCheck, IconLoader2 } from "@tabler/icons-react";
import { useSaveBarExitPhase } from "@/hooks/use-save-bar-exit-phase";
import { useContext, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type {
  SaveBarGroupMemberProps,
  SaveBarProps,
} from "@/lib/interfaces/save-bar";
import { SaveBarGroupContext, submitFormById } from "@/lib/save-bar-group";

export function SaveBar(props: SaveBarProps) {
  const group = useContext(SaveBarGroupContext);
  return group ? (
    <SaveBarGroupMember group={group} {...props} />
  ) : (
    <SaveBarView {...props} />
  );
}

function SaveBarGroupMember({
  group,
  show,
  formId,
  onSave,
  isSaving = false,
  onDiscard,
  saveButtonDataTour,
}: SaveBarGroupMemberProps) {
  const draftId = useId();
  useEffect(() => {
    group.setDraft(draftId, {
      isDirty: show,
      isSaving,
      save: () => (formId ? submitFormById(formId) : onSave?.()),
      discard: onDiscard,
      saveButtonDataTour,
    });
  });
  useEffect(() => () => group.removeDraft(draftId), [group, draftId]);
  return null;
}

export function SaveBarView({
  show,
  formId,
  onSave,
  isSaving = false,
  onDiscard,
  className,
  saveButtonDataTour,
}: SaveBarProps) {
  const { t } = useTranslation("common");
  const isMobile = useIsMobile();
  const saveButtonRef = useRef<HTMLButtonElement>(null);
  const saveBarRef = useRef<HTMLDivElement>(null);
  useSaveBarClearance(saveBarRef, show);
  useHotkeys({
    save:
      show && !isSaving
        ? () => saveButtonRef.current?.click()
        : undefined,
  });

  const { exitPhase, markDiscarding } = useSaveBarExitPhase(show, isSaving);

  if (!show && !exitPhase) return null;

  if (!show) {
    return createPortal(
      <div
        role="status"
        className={cn(
          "pointer-events-none fixed inset-x-0 z-50 mx-auto flex h-9 w-fit items-center gap-1.5 rounded-lg bg-popover px-3 py-1 text-xs shadow-popover ring-1 ring-border max-md:h-12",
          exitPhase === "leaving" &&
            "animate-out fade-out-0 slide-out-to-bottom-2 fill-mode-forwards duration-150 ease-in-soft",
          isMobile ? MOBILE_SAVE_BAR_CLASS : "bottom-8",
          className,
        )}
      >
        <IconCheck
          aria-hidden
          className="size-3.5 text-success-foreground animate-in zoom-in-50 fade-in-0 duration-200 ease-out-soft motion-reduce:animate-none"
        />
        <span>{t("unsavedChanges.saved")}</span>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div
      ref={saveBarRef}
      role="region"
      aria-label={t("unsavedChanges.message")}
      data-vaul-no-drag
      className={cn(
        "pointer-events-auto fixed inset-x-0 z-50 mx-auto flex w-fit items-center gap-3 rounded-lg bg-popover px-1 pl-2 py-1 text-xs shadow-popover ring-1 ring-border animate-in fade-in-0 slide-in-from-bottom-4 duration-200 ease-out-soft motion-reduce:animate-none",
        isMobile ? MOBILE_SAVE_BAR_CLASS : "bottom-8",
        className,
      )}
    >
      <span role="status" className="text-foreground/70">
        {isMobile ? t("unsavedChanges.short") : t("unsavedChanges.message")}
        {isSaving && (
          <span className="sr-only">{t("unsavedChanges.saving")}</span>
        )}
      </span>
      <div className="flex gap-1.5">
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            markDiscarding();
            onDiscard?.();
          }}
          disabled={isSaving}
        >
          {t("unsavedChanges.discard")}
        </Button>
        <Button
          ref={saveButtonRef}
          type={formId ? "submit" : "button"}
          form={formId}
          onClick={formId ? undefined : onSave}
          disabled={isSaving}
          data-tour={saveButtonDataTour}
        >
          {isSaving && <IconLoader2 className="size-3.5 animate-spin" />}
          {isSaving ? t("unsavedChanges.saving") : t("unsavedChanges.save")}
          {!isSaving && <HotkeyHint id="save" className="max-md:hidden" />}
        </Button>
      </div>
    </div>,
    document.body,
  );
}
