import { useEffect, useMemo, useRef } from "react";
import type { CapturedFrame, KeptFrame } from "@/lib/interfaces/scanner";

export function useKeptFrame(): KeptFrame {
  const keptRef = useRef<CapturedFrame | null>(null);
  const usesRef = useRef(new Map<CapturedFrame, number>());

  const keptFrame = useMemo<KeptFrame>(() => {
    const disposeWhenUnused = (frame: CapturedFrame) => {
      if (frame !== keptRef.current && !usesRef.current.has(frame)) frame.image.dispose();
    };
    return {
      current: () => keptRef.current,
      keep: (frame) => {
        const previous = keptRef.current;
        keptRef.current = frame;
        if (previous && previous !== frame) disposeWhenUnused(previous);
      },
      whileUsing: async (frame, work) => {
        usesRef.current.set(frame, (usesRef.current.get(frame) ?? 0) + 1);
        try {
          return await work();
        } finally {
          const remaining = (usesRef.current.get(frame) ?? 1) - 1;
          if (remaining > 0) usesRef.current.set(frame, remaining);
          else usesRef.current.delete(frame);
          disposeWhenUnused(frame);
        }
      },
    };
  }, []);

  useEffect(() => () => keptFrame.keep(null), [keptFrame]);

  return keptFrame;
}
