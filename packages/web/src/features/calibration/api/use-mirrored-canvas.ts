import { useEffect, useRef, type RefObject } from "react";

export function useMirroredCanvas(
  sourceRef: RefObject<HTMLCanvasElement | null>,
  isMirroring: boolean,
): RefObject<HTMLCanvasElement | null> {
  const mirrorRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isMirroring) return;
    let animationFrame = 0;
    const draw = () => {
      const source = sourceRef.current;
      const destination = mirrorRef.current;
      if (source && destination && source.width > 0 && source.height > 0) {
        if (
          destination.width !== source.width ||
          destination.height !== source.height
        ) {
          destination.width = source.width;
          destination.height = source.height;
        }
        destination.getContext("2d")?.drawImage(source, 0, 0);
      }
      animationFrame = requestAnimationFrame(draw);
    };
    animationFrame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animationFrame);
  }, [isMirroring, sourceRef]);

  return mirrorRef;
}
