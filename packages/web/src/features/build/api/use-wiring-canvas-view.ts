import {
  WIRING_CANVAS_BUTTON_ZOOM_FACTOR,
  WIRING_CANVAS_DRAG_THRESHOLD,
  WIRING_CANVAS_FIT_PADDING,
  WIRING_CANVAS_FIT_VIEW,
  WIRING_CANVAS_FOCUS_MIN_SCALE,
  WIRING_CANVAS_MAX_SCALE,
  WIRING_CANVAS_MIN_SCALE,
  WIRING_CANVAS_WHEEL_ZOOM_SPEED,
} from "@/lib/constants/wiring-canvas";
import type { WiringCanvasView, WiringPoint } from "@/lib/interfaces/wiring-canvas";
import type { PointerEvent, RefObject } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

function clampScale(scale: number) {
  return Math.min(WIRING_CANVAS_MAX_SCALE, Math.max(WIRING_CANVAS_MIN_SCALE, scale));
}

function zoomedAround(view: WiringCanvasView, factor: number, anchor: WiringPoint): WiringCanvasView {
  const scale = clampScale(view.scale * factor);
  const ratio = scale / view.scale;
  return {
    scale,
    x: anchor.x - (anchor.x - view.x) * ratio,
    y: anchor.y - (anchor.y - view.y) * ratio,
  };
}

function toSvgPoint(svg: SVGSVGElement, clientX: number, clientY: number): WiringPoint {
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: clientX, y: clientY };
  const inverse = matrix.inverse();
  return {
    x: inverse.a * clientX + inverse.c * clientY + inverse.e,
    y: inverse.b * clientX + inverse.d * clientY + inverse.f,
  };
}

export function useWiringCanvasView(
  svgRef: RefObject<SVGSVGElement | null>,
  worldSize: { width: number; height: number },
  zoomsWithPlainWheel: boolean,
) {
  const [view, setView] = useState<WiringCanvasView>(WIRING_CANVAS_FIT_VIEW);
  const pointers = useRef(new Map<number, WiringPoint>());
  const pinchDistance = useRef<number | null>(null);
  const dragDistance = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const zoomBy = useCallback(
    (factor: number) => setView((current) => zoomedAround(current, factor, { x: worldSize.width / 2, y: worldSize.height / 2 })),
    [worldSize.width, worldSize.height],
  );
  const zoomIn = useCallback(() => zoomBy(WIRING_CANVAS_BUTTON_ZOOM_FACTOR), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(1 / WIRING_CANVAS_BUTTON_ZOOM_FACTOR), [zoomBy]);
  const fit = useCallback(() => setView(WIRING_CANVAS_FIT_VIEW), []);
  const panBy = useCallback(
    (dx: number, dy: number) => setView((current) => ({ ...current, x: current.x + dx, y: current.y + dy })),
    [],
  );
  const focusOn = useCallback(
    (bounds: { minX: number; maxX: number; minY: number; maxY: number }) =>
      setView((current) => {
        const scale = Math.max(current.scale, WIRING_CANVAS_FOCUS_MIN_SCALE);
        return {
          scale,
          x: worldSize.width / 2 - ((bounds.minX + bounds.maxX) / 2) * scale,
          y: worldSize.height / 2 - ((bounds.minY + bounds.maxY) / 2) * scale,
        };
      }),
    [worldSize.width, worldSize.height],
  );

  const fitTo = useCallback(
    (bounds: { minX: number; maxX: number; minY: number; maxY: number }) => {
      const padding = WIRING_CANVAS_FIT_PADDING;
      const scale = Math.min(
        WIRING_CANVAS_MAX_SCALE,
        Math.max(
          1,
          Math.min(
            worldSize.width / (bounds.maxX - bounds.minX + padding * 2),
            worldSize.height / (bounds.maxY - bounds.minY + padding * 2),
          ),
        ),
      );
      setView({
        scale,
        x: worldSize.width / 2 - ((bounds.minX + bounds.maxX) / 2) * scale,
        y: worldSize.height / 2 - ((bounds.minY + bounds.maxY) / 2) * scale,
      });
    },
    [worldSize.width, worldSize.height],
  );

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const handleWheel = (event: WheelEvent) => {
      if (!zoomsWithPlainWheel && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const anchor = toSvgPoint(svg, event.clientX, event.clientY);
      setView((current) => zoomedAround(current, Math.exp(-event.deltaY * WIRING_CANVAS_WHEEL_ZOOM_SPEED), anchor));
    };
    svg.addEventListener("wheel", handleWheel, { passive: false });
    return () => svg.removeEventListener("wheel", handleWheel);
  }, [svgRef, zoomsWithPlainWheel]);

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) dragDistance.current = 0;
    pinchDistance.current = null;
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    const previous = pointers.current.get(event.pointerId);
    if (!svg || !previous) return;
    const next = { x: event.clientX, y: event.clientY };
    if (pointers.current.size === 1) {
      dragDistance.current += Math.hypot(next.x - previous.x, next.y - previous.y);
      if (dragDistance.current > WIRING_CANVAS_DRAG_THRESHOLD) {
        if (!isDragging) {
          setIsDragging(true);
          svg.setPointerCapture(event.pointerId);
        }
        const from = toSvgPoint(svg, previous.x, previous.y);
        const to = toSvgPoint(svg, next.x, next.y);
        panBy(to.x - from.x, to.y - from.y);
      }
    }
    pointers.current.set(event.pointerId, next);
    if (pointers.current.size === 2) {
      const [first, second] = [...pointers.current.values()];
      const distance = Math.hypot(first.x - second.x, first.y - second.y);
      if (pinchDistance.current) {
        const anchor = toSvgPoint(svg, (first.x + second.x) / 2, (first.y + second.y) / 2);
        const factor = distance / pinchDistance.current;
        setView((current) => zoomedAround(current, factor, anchor));
      }
      pinchDistance.current = distance;
      dragDistance.current = WIRING_CANVAS_DRAG_THRESHOLD + 1;
    }
  };

  const onPointerEnd = (event: PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(event.pointerId);
    pinchDistance.current = null;
    if (pointers.current.size === 0) setIsDragging(false);
  };

  const wasDragged = () => dragDistance.current > WIRING_CANVAS_DRAG_THRESHOLD;

  return {
    view,
    transform: `translate(${view.x} ${view.y}) scale(${view.scale})`,
    zoomPercent: Math.round(view.scale * 100),
    canZoomIn: view.scale < WIRING_CANVAS_MAX_SCALE,
    canZoomOut: view.scale > WIRING_CANVAS_MIN_SCALE,
    isFit: view.scale === 1 && view.x === 0 && view.y === 0,
    isDragging,
    fitTo,
    zoomIn,
    zoomOut,
    fit,
    focusOn,
    wasDragged,
    pointerHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onPointerLeave: onPointerEnd,
    },
  };
}
