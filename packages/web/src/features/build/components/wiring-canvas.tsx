import { Button } from "@/components/ui/button";
import { IconBadge } from "@/components/icon-badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useBuildSetup } from "@/features/build/api/use-build-setup";
import { useWiringCanvasView } from "@/features/build/api/use-wiring-canvas-view";
import { useWiringDiagramModel } from "@/features/build/api/use-wiring-diagram-model";
import {
  connectionBounds,
  connectionEndLabel,
  connectionsOfComponent,
} from "@/features/build/lib/wiring-diagram-model";
import { BOARD_INFO } from "@/lib/constants/build";
import { WIRING_PIN_KIND_CLASSES, WIRING_PIN_KINDS } from "@/lib/constants/wiring-boards";
import {
  SENSOR_CABLE_STRAND_COLORS,
  SERVO_CABLE_STRAND_COLORS,
  WAGO_LEVER_COLOR,
  WIRING_LAYERS,
  WIRING_LAYOUT,
  WIRING_REFERENCE_CONNECTION_PATTERNS,
} from "@/lib/constants/wiring-canvas";
import type {
  WireSwatchesProps,
  WiringCanvasProps,
  WiringComponentShapeProps,
  WiringConnectionListProps,
  WiringConnectionPathProps,
  WiringEmphasisNoticeProps,
  WiringHeaderPinProps,
  WiringLayer,
  WiringPin,
  WiringPoint,
  WiringSelection,
  WiringSelectionDetailsProps,
} from "@/lib/interfaces/wiring-canvas";
import { cn } from "@/lib/utils";
import {
  IconArrowsMaximize,
  IconArrowsMinimize,
  IconFocusCentered,
  IconPointer,
  IconZoomIn,
  IconZoomOut,
} from "@tabler/icons-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

function pathOf(points: WiringPoint[]) {
  return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
}

function pinLabelPosition(point: WiringPoint, side: WiringPin["side"]) {
  if (side === "right") return { x: point.x - 12, y: point.y + 4, anchor: "end" as const };
  if (side === "left") return { x: point.x + 12, y: point.y + 4, anchor: "start" as const };
  if (side === "top") return { x: point.x, y: point.y + 22, anchor: "middle" as const };
  return { x: point.x, y: point.y - 12, anchor: "middle" as const };
}

function WireSwatches({ colors }: WireSwatchesProps) {
  return (
    <span aria-hidden className="flex shrink-0 gap-0.5">
      {colors.map((color) => (
        <span
          key={color}
          className="inline-block size-3 rounded-full ring-1 ring-foreground/40"
          style={{ backgroundColor: color }}
        />
      ))}
    </span>
  );
}

function WiringConnectionPath({ connection, isDimmed, isSelected, onSelect }: WiringConnectionPathProps) {
  const isCable = connection.strokeColors.length > 1;
  const coreWidth = isSelected ? 5 : isCable ? 3 : 3.5;
  const { labelPoint, plug } = connection;

  return (
    <g
      role="presentation"
      onClick={() => onSelect(connection.id)}
      className={cn("cursor-pointer transition-opacity motion-reduce:transition-none", isDimmed && "opacity-15")}
    >
      {connection.paths.map((points) => (
        <path key={pathOf(points)} d={pathOf(points)} fill="none" stroke="transparent" strokeWidth={18} />
      ))}
      {connection.paths.map((points) => (
        <path key={pathOf(points)} d={pathOf(points)} fill="none" className="stroke-card" strokeWidth={coreWidth + 4} strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {connection.paths.map((points, index) => {
        const path = pathOf(points);
        return (
          <g key={path}>
            <path d={path} fill="none" className="stroke-foreground/45" strokeWidth={coreWidth + 1.5} strokeLinejoin="round" strokeLinecap="round" />
            <path d={path} fill="none" stroke={connection.strokeColors[index] ?? connection.strokeColors[0]} strokeWidth={coreWidth} strokeLinejoin="round" strokeLinecap="round" />
          </g>
        );
      })}
      {plug && (
        <rect x={plug.x} y={plug.y} width={plug.width} height={plug.height} rx={3} className="fill-foreground/85 stroke-card" strokeWidth={1.5} />
      )}
      {connection.showsLabel && (
        <text
          x={labelPoint.isVertical ? labelPoint.x - 9 : labelPoint.x}
          y={labelPoint.isVertical ? labelPoint.y : labelPoint.y - 9}
          transform={labelPoint.isVertical ? `rotate(-90 ${labelPoint.x - 9} ${labelPoint.y})` : undefined}
          textAnchor="middle"
          fontSize={12}
          fontWeight={600}
          className="fill-foreground stroke-background"
          strokeWidth={4}
          paintOrder="stroke"
        >
          {connection.label}
        </text>
      )}
    </g>
  );
}

function WiringHeaderPin({ pin }: WiringHeaderPinProps) {
  if (!pin.pill || !pin.headerPoint || !pin.kind) return null;
  const classes = WIRING_PIN_KIND_CLASSES[pin.kind];
  const pillLeft = Math.min(pin.pill.innerX, pin.point.x);
  const height = WIRING_LAYOUT.pill.height;

  return (
    <g className={cn(pin.isUnused && "opacity-70")}>
      <line x1={pin.headerPoint.x} y1={pin.headerPoint.y} x2={pin.pill.innerX} y2={pin.point.y} className="stroke-foreground/20" strokeWidth={1.5} />
      <rect
        x={pin.headerPoint.x - 6}
        y={pin.headerPoint.y - 6}
        width={12}
        height={12}
        rx={3}
        className={pin.isUnused ? "fill-foreground/15" : "fill-foreground"}
      />
      <rect
        x={pillLeft}
        y={pin.point.y - height / 2}
        width={pin.pill.width}
        height={height}
        rx={height / 2}
        className={cn(classes.fill, !pin.isUnused && classes.stroke)}
        strokeWidth={pin.isUnused ? 0 : 1.5}
      />
      <text
        x={pillLeft + pin.pill.width / 2}
        y={pin.point.y + 4}
        textAnchor="middle"
        fontSize={11.5}
        fontWeight={pin.isUnused ? 500 : 700}
        className={classes.text}
      >
        {pin.label}
      </text>
    </g>
  );
}

function WiringComponentShape({ component, isDimmed, isSelected, onSelect }: WiringComponentShapeProps) {
  const layout = WIRING_LAYOUT;
  const isServo = component.kind === "servo";
  const isSensor = component.kind === "sensor";
  const isWago = component.kind === "wago";

  return (
    <g
      role="presentation"
      onClick={() => onSelect(component.id)}
      className={cn("cursor-pointer transition-opacity motion-reduce:transition-none", isDimmed && "opacity-30")}
    >
      <rect
        x={component.x}
        y={component.y}
        width={component.width}
        height={component.height}
        rx={isServo ? 10 : layout.cardRadius}
        className={cn("fill-card", isSelected ? "stroke-primary" : "stroke-foreground/10")}
        strokeWidth={isSelected ? 3 : 1}
      />
      <text
        x={component.titlePoint?.x ?? component.x + 14}
        y={component.titlePoint?.y ?? (isServo ? component.y + component.height / 2 + 4.5 : isWago ? component.y + 44 : component.y + (isSensor ? layout.sensor.titleOffset : layout.titleOffset))}
        fontSize={isServo || isWago ? 12.5 : 15}
        fontWeight={600}
        className="fill-foreground"
      >
        {component.shortTitle ?? component.title}
      </text>
      {component.subtitle && (
        <text
          x={component.titlePoint?.x ?? component.x + 14}
          y={component.titlePoint ? component.titlePoint.y + layout.subtitleOffset - layout.titleOffset : component.y + (isSensor ? layout.sensor.subtitleOffset : layout.subtitleOffset)}
          fontSize={12}
          className="fill-foreground/70"
        >
          {component.subtitle}
        </text>
      )}
      {component.leverCount > 0 &&
        Array.from({ length: component.leverCount }, (_, index) => {
          const wago = layout.wago;
          const leversWidth = component.leverCount * (wago.leverWidth + wago.leverGap) - wago.leverGap;
          return (
            <rect
              key={index}
              x={component.x + component.width / 2 - leversWidth / 2 + index * (wago.leverWidth + wago.leverGap)}
              y={component.y + wago.leverTop}
              width={wago.leverWidth}
              height={wago.leverHeight}
              rx={2}
              fill={WAGO_LEVER_COLOR}
            />
          );
        })}
      {component.captions.map((caption) => (
        <text
          key={`${caption.text}-${caption.x}-${caption.y}`}
          x={caption.x}
          y={caption.y}
          textAnchor={caption.anchor}
          fontSize={11}
          fontWeight={600}
          className="fill-foreground/70"
        >
          {caption.text}
        </text>
      ))}
      {component.pins.map((pin) => {
        if (pin.pill) return <WiringHeaderPin key={pin.id} pin={pin} />;
        const label = pinLabelPosition(pin.point, pin.side);
        const classes = pin.kind ? WIRING_PIN_KIND_CLASSES[pin.kind] : null;
        return (
          <g key={pin.id}>
            <circle
              cx={pin.point.x}
              cy={pin.point.y}
              r={pin.isLabelHidden ? 4 : 5}
              className={pin.isUnused ? "fill-card stroke-foreground/35" : "fill-foreground stroke-card"}
              strokeWidth={1.5}
            />
            {pin.label && !pin.isLabelHidden && (
              <text
                x={label.x}
                y={label.y}
                textAnchor={label.anchor}
                fontSize={12}
                fontWeight={pin.isUnused ? 400 : 600}
                className={pin.isUnused ? "fill-foreground/70" : (classes?.text ?? "fill-foreground")}
              >
                {pin.label}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

function WiringSelectionDetails({ model, selection, onSelectConnection, onClear }: WiringSelectionDetailsProps) {
  const { t } = useTranslation("build");
  const connection = selection?.kind === "connection" ? model.connections.find((item) => item.id === selection.id) : null;
  const component = selection?.kind === "component" ? model.components.find((item) => item.id === selection.id) : null;

  if (!connection && !component) {
    return (
      <div className="flex items-start gap-3 rounded-card bg-foreground/6 p-3 text-sm/relaxed">
        <IconBadge aria-hidden>
          <IconPointer />
        </IconBadge>
        <div className="flex flex-col gap-0.5">
          <p className="font-heading font-semibold">{t("wiring.canvas.nothingSelected")}</p>
          <p className="text-foreground/70">{t("wiring.canvas.selectHint")}</p>
        </div>
      </div>
    );
  }

  return (
    <div role="status" className="flex flex-col gap-2 rounded-card bg-foreground/6 p-3 text-sm/relaxed">
      <div className="flex items-start justify-between gap-2">
        <p className="font-heading font-semibold">{connection?.label ?? component?.title}</p>
        <Button variant="ghost" size="marketing" onClick={onClear}>
          {t("wiring.canvas.clear")}
        </Button>
      </div>
      {connection && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-foreground/70">{t("wiring.canvas.from")}</dt>
          <dd>{connectionEndLabel(model, connection.from)}</dd>
          <dt className="text-foreground/70">{t("wiring.canvas.to")}</dt>
          <dd>
            <ul>
              {connection.to.map((target) => (
                <li key={`${target.componentId}-${target.pinId}`}>{connectionEndLabel(model, target)}</li>
              ))}
            </ul>
          </dd>
          <dt className="text-foreground/70">{t("wiring.canvas.wire")}</dt>
          <dd className="flex items-center gap-2">
            <WireSwatches colors={connection.strokeColors} />
            {connection.colorName}
          </dd>
        </dl>
      )}
      {connection?.note && <p className="text-foreground/70">{connection.note}</p>}
      {component && (
        <>
          {component.subtitle && <p className="text-foreground/70">{component.subtitle}</p>}
          <p className="font-medium">{t("wiring.canvas.partConnections")}</p>
          <ul className="flex flex-col gap-1">
            {connectionsOfComponent(model, component.id).map((item) => (
              <li key={item.id}>
                <Button variant="ghost" size="marketing" className="h-auto justify-start gap-2 text-left whitespace-normal" onClick={() => onSelectConnection(item.id)}>
                  <WireSwatches colors={item.strokeColors} />
                  {item.label}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function WiringConnectionList({ model, visibleLayers, selection, onSelectConnection }: WiringConnectionListProps) {
  const { t } = useTranslation("build");
  const visibleConnections = model.connections.filter((item) => visibleLayers.includes(item.layer));

  return (
    <AccordionItem value="connections" className="border-b-0">
      <AccordionTrigger className="text-sm font-semibold">
        {t("wiring.canvas.allConnections", { count: visibleConnections.length })}
      </AccordionTrigger>
      <AccordionContent className="flex flex-col gap-3 pb-0">
        {WIRING_LAYERS.filter((layer) => visibleConnections.some((item) => item.layer === layer)).map((layer) => (
          <section key={layer} className="flex flex-col gap-1">
            <h5 className="text-sm font-semibold">{t(`wiring.canvas.layers.${layer}`)}</h5>
            <ul className="flex flex-col">
              {visibleConnections
                .filter((item) => item.layer === layer)
                .map((item) => {
                  const isSelected = selection?.kind === "connection" && selection.id === item.id;
                  return (
                    <li key={item.id}>
                      <Button
                        variant={isSelected ? "selected" : "ghost"}
                        size="marketing"
                        aria-pressed={isSelected}
                        className="h-auto w-full justify-start gap-2 py-1.5 text-left whitespace-normal"
                        onClick={() => onSelectConnection(item.id)}
                      >
                        <WireSwatches colors={item.strokeColors} />
                        <span className="flex flex-col">
                          <span className="font-medium">{item.label}</span>
                          <span className="text-foreground/70">
                            {t("wiring.canvas.fromTo", {
                              from: connectionEndLabel(model, item.from),
                              to: item.to.map((target) => connectionEndLabel(model, target)).join(", "),
                            })}
                          </span>
                        </span>
                      </Button>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </AccordionContent>
    </AccordionItem>
  );
}

function WiringLegend() {
  const { t } = useTranslation("build");
  const { usesAllInOneBoard } = useBuildSetup();

  return (
    <AccordionItem value="legend">
      <AccordionTrigger className="text-sm font-semibold">{t("wiring.canvas.legend.title")}</AccordionTrigger>
      <AccordionContent className="grid gap-4 pb-3 text-sm/relaxed md:grid-cols-2">
        {!usesAllInOneBoard && <section className="flex flex-col gap-1.5">
          <h5 className="font-semibold">{t("wiring.canvas.legend.pins")}</h5>
          <ul className="flex flex-col gap-1">
            {WIRING_PIN_KINDS.map((kind) => (
              <li key={kind} className="flex items-center gap-2">
                <svg aria-hidden width={28} height={14} className="shrink-0">
                  <rect x={1} y={1} width={26} height={12} rx={6} className={cn(WIRING_PIN_KIND_CLASSES[kind].fill, WIRING_PIN_KIND_CLASSES[kind].stroke)} strokeWidth={1.5} />
                </svg>
                {t(`wiring.canvas.pinKinds.${kind}`)}
              </li>
            ))}
          </ul>
          <p className="text-foreground/70">{t("wiring.canvas.legend.fadedPins")}</p>
        </section>}
        <section className="flex flex-col gap-1.5">
          <h5 className="font-semibold">{t("wiring.canvas.legend.wires")}</h5>
          <ul className="flex flex-col gap-1">
            <li className="flex items-center gap-2">
              <WireSwatches colors={SERVO_CABLE_STRAND_COLORS} />
              {t("wiring.canvas.legend.servoCable")}
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden className="inline-block h-4 w-2.5 shrink-0 rounded-sm bg-foreground/85" />
              {t(usesAllInOneBoard ? "allInOne.legend.plug" : "wiring.canvas.legend.servoPlug")}
            </li>
            <li className="flex items-center gap-2">
              {usesAllInOneBoard ? (
                <>
                  <WireSwatches colors={SENSOR_CABLE_STRAND_COLORS} />
                  {t("allInOne.legend.sensorCable")}
                </>
              ) : (
                <>
                  <span aria-hidden className="inline-block h-2 w-3 shrink-0 rounded-sm" style={{ backgroundColor: WAGO_LEVER_COLOR }} />
                  {t("wiring.canvas.legend.wago")}
                </>
              )}
            </li>
          </ul>
          <p className="text-foreground/70">{t("wiring.sections.diagram.anyColorNote")}</p>
        </section>
      </AccordionContent>
    </AccordionItem>
  );
}

function WiringEmphasisNotice({ emphasis, isShowing, count, onToggle }: WiringEmphasisNoticeProps) {
  const { t } = useTranslation("build");

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-card bg-primary/10 px-3 py-2 text-sm/relaxed">
      <p className="min-w-0 flex-1">
        {isShowing
          ? t("wiring.canvas.emphasis.showing", { count, table: emphasis.title })
          : t("wiring.canvas.emphasis.hidden", { table: emphasis.title })}
      </p>
      <Button variant="outline" size="marketing" aria-pressed={isShowing} onClick={onToggle}>
        {isShowing ? t("wiring.canvas.emphasis.showAll") : t("wiring.canvas.emphasis.highlight", { table: emphasis.title })}
      </Button>
    </div>
  );
}

export function WiringCanvas({ emphasis }: WiringCanvasProps) {
  const { t } = useTranslation("build");
  const { boardType, moduleCount, usesAllInOneBoard } = useBuildSetup();
  const model = useWiringDiagramModel();
  const svgRef = useRef<SVGSVGElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [visibleLayers, setVisibleLayers] = useState<WiringLayer[]>(WIRING_LAYERS);
  const [selection, setSelection] = useState<WiringSelection>(null);
  const [isShowingEmphasis, setIsShowingEmphasis] = useState(true);
  const canvas = useWiringCanvasView(svgRef, model, isExpanded);
  const { fitTo } = canvas;
  const gridPatternId = useId();
  const hintId = useId();
  const emphasizedReference = emphasis?.reference;
  const emphasizedConnections = useMemo(
    () =>
      emphasizedReference
        ? model.connections.filter((item) => WIRING_REFERENCE_CONNECTION_PATTERNS[emphasizedReference].test(item.id))
        : [],
    [emphasizedReference, model],
  );

  useEffect(() => {
    if (emphasizedConnections.length === 0) return;
    fitTo(connectionBounds(emphasizedConnections.flatMap((item) => item.paths)));
  }, [emphasizedConnections, fitTo]);

  useEffect(() => {
    if (!isExpanded) return;
    expandButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsExpanded(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isExpanded]);

  const visibleConnections = model.connections.filter((item) => visibleLayers.includes(item.layer));
  const highlightedConnectionIds = new Set<string>(
    selection?.kind === "connection"
      ? [selection.id]
      : selection?.kind === "component"
        ? connectionsOfComponent(model, selection.id).map((item) => item.id)
        : isShowingEmphasis
          ? emphasizedConnections.map((item) => item.id)
          : [],
  );
  const highlightedComponentIds = new Set<string>(
    model.connections
      .filter((item) => highlightedConnectionIds.has(item.id))
      .flatMap((item) => [item.from.componentId, ...item.to.map((target) => target.componentId)]),
  );
  if (selection?.kind === "component") highlightedComponentIds.add(selection.id);
  const hasSelection = highlightedConnectionIds.size > 0 || selection !== null;
  const orderedConnections = [
    ...visibleConnections.filter((item) => !highlightedConnectionIds.has(item.id)),
    ...visibleConnections.filter((item) => highlightedConnectionIds.has(item.id)),
  ];
  const boardName = usesAllInOneBoard ? t("allInOne.board.title") : BOARD_INFO[boardType].displayName;
  const modelLayers = WIRING_LAYERS.filter((layer) => model.connections.some((item) => item.layer === layer));

  const selectConnection = (id: string) => {
    if (canvas.wasDragged()) return;
    setSelection({ kind: "connection", id });
  };
  const selectComponent = (id: string) => {
    if (canvas.wasDragged()) return;
    setSelection({ kind: "component", id });
  };
  const selectConnectionFromList = (id: string) => {
    const connection = model.connections.find((item) => item.id === id);
    if (!connection) return;
    setVisibleLayers((current) => (current.includes(connection.layer) ? current : [...current, connection.layer]));
    setSelection({ kind: "connection", id });
    canvas.focusOn(connectionBounds(connection.paths));
  };
  const toggleEmphasis = () => {
    if (!isShowingEmphasis) {
      setSelection(null);
      fitTo(connectionBounds(emphasizedConnections.flatMap((item) => item.paths)));
    }
    setIsShowingEmphasis((current) => !current);
  };
  const toggleLayer = (layer: WiringLayer) =>
    setVisibleLayers((current) =>
      current.includes(layer) ? current.filter((item) => item !== layer) : [...current, layer],
    );

  return (
    <div className={cn("flex flex-col gap-2", isExpanded && "fixed inset-0 z-50 overflow-y-auto bg-background p-3 md:p-4")}>
      <div className="flex flex-wrap items-center gap-1.5">
        <div role="group" aria-label={t("wiring.canvas.layersLabel")} className="flex flex-wrap gap-1.5">
          {modelLayers.map((layer) => {
            const isVisible = visibleLayers.includes(layer);
            return (
              <Button
                key={layer}
                variant={isVisible ? "outline-selected" : "outline"}
                size="marketing"
                aria-pressed={isVisible}
                onClick={() => toggleLayer(layer)}
              >
                {t(`wiring.canvas.layers.${layer}`)}
              </Button>
            );
          })}
        </div>
        <Button
          ref={expandButtonRef}
          variant="outline"
          size="marketing"
          className="ml-auto"
          aria-pressed={isExpanded}
          onClick={() => setIsExpanded((current) => !current)}
        >
          {isExpanded ? <IconArrowsMinimize /> : <IconArrowsMaximize />}
          {isExpanded ? t("wiring.canvas.collapse") : t("wiring.canvas.expand")}
        </Button>
      </div>
      {emphasis && emphasizedConnections.length > 0 && (
        <WiringEmphasisNotice
          emphasis={emphasis}
          isShowing={isShowingEmphasis}
          count={emphasizedConnections.length}
          onToggle={toggleEmphasis}
        />
      )}
      <div
        role="group"
        aria-roledescription={t("wiring.canvas.roleDescription")}
        aria-label={t("wiring.canvas.ariaLabel", { board: boardName, count: moduleCount })}
        aria-describedby={hintId}
        className={cn("relative overflow-hidden rounded-card bg-foreground/6", isExpanded ? "min-h-[60vh] flex-1" : "min-h-80")}
        style={isExpanded ? undefined : { aspectRatio: `${model.width} / ${model.height}` }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${model.width} ${model.height}`}
          className={cn(
            "size-full select-none",
            canvas.isDragging ? "cursor-grabbing" : "cursor-grab",
            isExpanded ? "touch-none" : "touch-pan-y",
          )}
          aria-hidden
          {...canvas.pointerHandlers}
        >
          <defs>
            <pattern id={gridPatternId} width={24} height={24} patternUnits="userSpaceOnUse">
              <circle cx={2} cy={2} r={1.2} className="fill-foreground/12" />
            </pattern>
          </defs>
          <g transform={canvas.transform}>
            <rect
              x={-model.width}
              y={-model.height}
              width={model.width * 3}
              height={model.height * 3}
              fill={`url(#${gridPatternId})`}
              onClick={() => !canvas.wasDragged() && setSelection(null)}
              role="presentation"
            />
            {model.moduleGroups.map((group) => {
              const labelX = group.isLabelOnTop ? group.x + group.width / 2 : group.x + WIRING_LAYOUT.moduleGroup.labelInset;
              const labelY = group.isLabelOnTop ? group.y + WIRING_LAYOUT.moduleGroup.labelInset : group.y + group.height / 2;
              return (
                <g key={group.id} className={cn(hasSelection && "opacity-40")}>
                  <rect x={group.x} y={group.y} width={group.width} height={group.height} rx={WIRING_LAYOUT.cardRadius} className="fill-foreground/6" />
                  <text
                    x={labelX}
                    y={labelY}
                    transform={group.isLabelOnTop ? undefined : `rotate(-90 ${labelX} ${labelY})`}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={600}
                    className="fill-foreground/70"
                  >
                    {group.label}
                  </text>
                </g>
              );
            })}
            {model.components.map((component) => (
              <WiringComponentShape
                key={component.id}
                component={component}
                isDimmed={hasSelection && !highlightedComponentIds.has(component.id)}
                isSelected={selection?.kind === "component" && selection.id === component.id}
                onSelect={selectComponent}
              />
            ))}
            {orderedConnections.map((connection) => (
              <WiringConnectionPath
                key={connection.id}
                connection={connection}
                isDimmed={hasSelection && !highlightedConnectionIds.has(connection.id)}
                isSelected={highlightedConnectionIds.has(connection.id)}
                onSelect={selectConnection}
              />
            ))}
          </g>
        </svg>
        <div className="absolute top-2 right-2 flex flex-col items-center gap-0.5 rounded-xl bg-card p-1 shadow-popover ring-1 ring-border">
          <Button variant="ghost" size="icon" aria-label={t("wiring.canvas.zoomIn")} title={t("wiring.canvas.zoomIn")} disabled={!canvas.canZoomIn} onClick={canvas.zoomIn}>
            <IconZoomIn />
          </Button>
          <span className="text-sm tabular-nums" aria-live="polite">
            {t("wiring.canvas.zoomLevel", { percent: canvas.zoomPercent })}
          </span>
          <Button variant="ghost" size="icon" aria-label={t("wiring.canvas.zoomOut")} title={t("wiring.canvas.zoomOut")} disabled={!canvas.canZoomOut} onClick={canvas.zoomOut}>
            <IconZoomOut />
          </Button>
          <Button variant="ghost" size="icon" aria-label={t("wiring.canvas.fit")} title={t("wiring.canvas.fit")} disabled={canvas.isFit} onClick={canvas.fit}>
            <IconFocusCentered />
          </Button>
        </div>
      </div>
      <p id={hintId} className="text-sm/relaxed text-foreground/70">
        {isExpanded ? t("wiring.canvas.hintExpanded") : t("wiring.canvas.hint")}
      </p>
      <WiringSelectionDetails
        model={model}
        selection={selection}
        onSelectConnection={selectConnectionFromList}
        onClear={() => setSelection(null)}
      />
      <Accordion multiple>
        <WiringLegend />
        <WiringConnectionList
          model={model}
          visibleLayers={visibleLayers}
          selection={selection}
          onSelectConnection={selectConnectionFromList}
        />
      </Accordion>
    </div>
  );
}
