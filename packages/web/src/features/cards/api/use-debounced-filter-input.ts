import { CARD_FILTER_TEXT_INPUT_DEBOUNCE_MS } from "@/lib/constants/cards";
import { useEffect, useRef, useState } from "react";

export function useDebouncedFilterInput(committed: string, onCommit: (text: string) => void) {
  const [text, setText] = useState(committed);
  const [syncedCommitted, setSyncedCommitted] = useState(committed);
  const onCommitRef = useRef(onCommit);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (syncedCommitted !== committed) {
    setSyncedCommitted(committed);
    if (text.trim() !== committed) setText(committed);
  }

  useEffect(() => {
    onCommitRef.current = onCommit;
  });

  useEffect(
    () => () => {
      if (commitTimer.current) clearTimeout(commitTimer.current);
    },
    [],
  );

  const changeText = (next: string) => {
    setText(next);
    if (commitTimer.current) clearTimeout(commitTimer.current);
    commitTimer.current = setTimeout(() => {
      commitTimer.current = null;
      onCommitRef.current(next);
    }, CARD_FILTER_TEXT_INPUT_DEBOUNCE_MS);
  };

  return [text, changeText] as const;
}
