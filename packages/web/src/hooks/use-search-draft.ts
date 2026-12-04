import type { SearchDraftOptions } from "@/lib/interfaces/nav";
import { useCallback, useEffect, useRef, useState } from "react";

export function useSearchDraft({ value, onCommit, delayMs }: SearchDraftOptions) {
  const [draft, setDraft] = useState(value);
  const committedValueRef = useRef(value);
  const onCommitRef = useRef(onCommit);

  useEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  useEffect(() => {
    if (value === committedValueRef.current) return;
    committedValueRef.current = value;
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (draft === committedValueRef.current) return;
    const timeout = setTimeout(() => {
      committedValueRef.current = draft;
      onCommitRef.current(draft);
    }, delayMs);
    return () => clearTimeout(timeout);
  }, [draft, delayMs]);

  const commitNow = useCallback(() => {
    if (draft === committedValueRef.current) return;
    committedValueRef.current = draft;
    onCommitRef.current(draft);
  }, [draft]);

  return { draft, setDraft, commitNow, isPending: draft !== value };
}
