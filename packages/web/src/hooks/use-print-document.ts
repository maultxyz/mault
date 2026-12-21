import { GUIDE_PRINT_IMAGE_WAIT_MS } from "@/lib/constants/guide";
import { LABEL_PRINT_ROOT_ATTRIBUTE } from "@/lib/constants/label-sheets";
import type { PrintDocument, PrintDocumentOptions } from "@/lib/interfaces/guide";
import { guidePrintPageStyle } from "@/lib/print-page-style";
import { useCallback, useEffect, useRef, useState } from "react";

function waitForPrintImages(): Promise<unknown> {
  const images = Array.from(
    document.querySelectorAll<HTMLImageElement>(
      `[${LABEL_PRINT_ROOT_ATTRIBUTE}] img`,
    ),
  );
  const loaded = Promise.all(
    images.map((image) =>
      image.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
            image.addEventListener("load", resolve, { once: true });
            image.addEventListener("error", resolve, { once: true });
          }),
    ),
  );
  const timeout = new Promise((resolve) =>
    setTimeout(resolve, GUIDE_PRINT_IMAGE_WAIT_MS),
  );
  return Promise.race([loaded, timeout]);
}

export function usePrintDocument(options: PrintDocumentOptions): PrintDocument {
  const [isPrinting, setIsPrinting] = useState(false);
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  useEffect(() => {
    if (!isPrinting) return;
    const pageStyle = document.createElement("style");
    pageStyle.textContent = guidePrintPageStyle(optionsRef.current.footer);
    document.head.appendChild(pageStyle);
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");
    root.classList.remove("dark");
    const previousTitle = document.title;
    document.title = optionsRef.current.title;
    let isCancelled = false;
    const finishPrinting = () => setIsPrinting(false);
    window.addEventListener("afterprint", finishPrinting);
    void waitForPrintImages().then(() => {
      if (!isCancelled) window.print();
    });

    return () => {
      isCancelled = true;
      window.removeEventListener("afterprint", finishPrinting);
      pageStyle.remove();
      if (wasDark) root.classList.add("dark");
      document.title = previousTitle;
    };
  }, [isPrinting]);

  const print = useCallback(() => setIsPrinting(true), []);
  return { isPrinting, print };
}
