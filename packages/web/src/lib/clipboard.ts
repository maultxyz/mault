import {
  COPIED_STATE_DURATION_MS,
  COPY_TRIGGER_MATCH_WINDOW_MS,
  COPY_TRIGGER_SELECTOR,
} from "@/lib/constants/motion";
import { toast } from "@/lib/toast";

let lastActivatedControl: { element: HTMLElement; activatedAt: number } | null = null;

if (typeof document !== "undefined") {
  document.addEventListener(
    "click",
    (event) => {
      const control =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(COPY_TRIGGER_SELECTOR)
          : null;
      lastActivatedControl = control ? { element: control, activatedAt: Date.now() } : null;
    },
    true,
  );
}

function showCopiedOnTrigger() {
  const control = lastActivatedControl;
  lastActivatedControl = null;
  if (!control || !control.element.isConnected) return;
  if (Date.now() - control.activatedAt > COPY_TRIGGER_MATCH_WINDOW_MS) return;
  const { element } = control;
  delete element.dataset.copied;
  void element.offsetWidth;
  element.dataset.copied = "";
  setTimeout(() => {
    delete element.dataset.copied;
  }, COPIED_STATE_DURATION_MS);
}

export async function copyTextFromPromise(text: Promise<string>): Promise<void> {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": text.then(
            (value) => new Blob([value], { type: "text/plain" }),
          ),
        }),
      ]);
      showCopiedOnTrigger();
      return;
    } catch {
      await text;
    }
  }
  await navigator.clipboard.writeText(await text);
  showCopiedOnTrigger();
}

export async function copyWithToast(
  text: string,
  copiedMessage: string,
  copyFailedMessage: string,
): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    showCopiedOnTrigger();
    toast.success(copiedMessage);
  } catch {
    toast.error(copyFailedMessage);
  }
}
