import { useEffect, useRef } from "react";

export function useOnOpen(open: boolean, onOpen: () => void) {
  const latestOnOpen = useRef(onOpen);

  useEffect(() => {
    latestOnOpen.current = onOpen;
  });

  useEffect(() => {
    if (open) latestOnOpen.current();
  }, [open]);
}
