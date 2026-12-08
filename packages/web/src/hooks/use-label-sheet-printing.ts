import type { LabelSheetPrinting } from "@/lib/interfaces/label-sheets";
import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import { flushSync } from "react-dom";

function renderAllSheetsNow(
  rendersAllSheetsRef: RefObject<boolean>,
  setRendersAllSheets: Dispatch<SetStateAction<boolean>>,
) {
  if (rendersAllSheetsRef.current) return;
  rendersAllSheetsRef.current = true;
  flushSync(() => setRendersAllSheets(true));
}

export function useLabelSheetPrinting(): LabelSheetPrinting {
  const [rendersAllSheets, setRendersAllSheets] = useState(false);
  const rendersAllSheetsRef = useRef(false);

  useEffect(() => {
    const renderAllSheetsBeforePrinting = () =>
      renderAllSheetsNow(rendersAllSheetsRef, setRendersAllSheets);
    const releaseSheetsAfterPrinting = () => {
      rendersAllSheetsRef.current = false;
      setRendersAllSheets(false);
    };
    window.addEventListener("beforeprint", renderAllSheetsBeforePrinting);
    window.addEventListener("afterprint", releaseSheetsAfterPrinting);
    return () => {
      window.removeEventListener("beforeprint", renderAllSheetsBeforePrinting);
      window.removeEventListener("afterprint", releaseSheetsAfterPrinting);
    };
  }, []);

  return {
    rendersAllSheets,
    printAllSheets: () => {
      renderAllSheetsNow(rendersAllSheetsRef, setRendersAllSheets);
      window.print();
    },
  };
}
