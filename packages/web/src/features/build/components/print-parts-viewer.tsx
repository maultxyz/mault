import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SorterVisibilitySelect } from "@/components/sorter-visibility-select";
import { PrintPartsKey } from "@/features/build/components/print-parts-key";
import { printPartImagesStore } from "@/features/build/lib/print-part-images-store";
import {
  PRINT_PART_IMAGE_PARTS,
  PRINT_PART_IMAGE_SIZE,
} from "@/lib/constants/build";
import type { PrintPartsViewerProps } from "@/lib/interfaces/build";
import type {
  SorterModelStatus,
  SorterPrintPart,
  SorterVisibleScope,
} from "@/lib/interfaces/sorter-model";
import { SorterScene } from "@/lib/sorter-model/sorter-scene";
import { clampSorterVisibleScope } from "@/lib/sorter-model/sorter-visibility";
import {
  IconAlertTriangle,
  IconEye,
  IconFocusCentered,
} from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export default function PrintPartsViewer({
  moduleCount,
  breakoutHeight,
  isBreakoutBoard,
  hasFeederColumn,
  entries,
}: PrintPartsViewerProps) {
  const { t } = useTranslation("build");
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SorterScene | null>(null);
  const [status, setStatus] = useState<SorterModelStatus>("loading");
  const [selected, setSelected] = useState<SorterPrintPart | null>(null);
  const [preview, setPreview] = useState<SorterPrintPart | null>(null);
  const [xray, setXray] = useState(false);
  const [requestedVisibleScope, setRequestedVisibleScope] = useState<SorterVisibleScope>({
    kind: "all",
  });
  const setupRef = useRef({ moduleCount, breakoutHeight, hasFeederColumn });
  setupRef.current = { moduleCount, breakoutHeight, hasFeederColumn };

  const listed = (part: SorterPrintPart | null) =>
    part !== null && entries.some((entry) => entry.part === part) ? part : null;
  const activeSelection = listed(selected);
  const isolated = listed(preview) ?? activeSelection;
  const visibleScope = clampSorterVisibleScope(
    requestedVisibleScope,
    moduleCount,
    activeSelection !== null,
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const showLoadFailure = () => {
      setStatus("error");
      printPartImagesStore.setError();
    };
    let scene: SorterScene;
    try {
      scene = new SorterScene({
        container,
        palette: "print",
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)")
          .matches,
        onLoad: () => setStatus("ready"),
        onError: showLoadFailure,
      });
    } catch {
      showLoadFailure();
      return;
    }
    scene.setModuleCount(setupRef.current.moduleCount);
    scene.setBreakoutHeight(setupRef.current.breakoutHeight);
    scene.setHasFeederColumn(setupRef.current.hasFeederColumn);
    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setModuleCount(moduleCount);
  }, [moduleCount]);

  useEffect(() => {
    sceneRef.current?.setBreakoutHeight(breakoutHeight);
  }, [breakoutHeight]);

  useEffect(() => {
    sceneRef.current?.setHasFeederColumn(hasFeederColumn);
  }, [hasFeederColumn]);

  useEffect(() => {
    sceneRef.current?.setCoverVisible(true);
  }, [status]);

  useEffect(() => {
    sceneRef.current?.setIsolatedPart(isolated);
  }, [isolated, status]);

  useEffect(() => {
    sceneRef.current?.setXray(xray);
  }, [xray, status]);

  useEffect(() => {
    sceneRef.current?.setVisibleScope(visibleScope);
  }, [visibleScope, status]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (status !== "ready" || !scene) return;
    printPartImagesStore.setImages(
      scene.capturePartImages(PRINT_PART_IMAGE_PARTS, PRINT_PART_IMAGE_SIZE),
    );
  }, [status, moduleCount, breakoutHeight, hasFeederColumn]);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative h-80 overflow-hidden rounded-lg border bg-muted/40 sm:h-[28rem]">
        <div
          ref={containerRef}
          role="img"
          aria-label={t("printModel.label", { count: moduleCount })}
          className="size-full cursor-grab active:cursor-grabbing"
        />
        {status === "loading" && (
          <Skeleton className="absolute inset-0 rounded-none" />
        )}
        {status === "error" && (
          <div className="absolute inset-0 grid place-items-center p-4">
            <Callout variant="error" icon={IconAlertTriangle}>
              {t("printModel.loadFailed")}
            </Callout>
          </div>
        )}
        {status === "ready" && (
          <div className="absolute top-2 right-2 flex flex-wrap justify-end gap-1.5">
            <SorterVisibilitySelect
              moduleCount={moduleCount}
              scope={visibleScope}
              onScopeChange={setRequestedVisibleScope}
              partOptionLabel={t("printModel.selectedPartOnly")}
              hasSelectedPart={activeSelection !== null}
              triggerClassName="bg-background/80"
            />
            <Button
              variant={xray ? "default" : "outline"}
              aria-pressed={xray}
              onClick={() => setXray((value) => !value)}
              className={xray ? undefined : "bg-background/80"}
            >
              <IconEye />
              {t("printModel.xray")}
            </Button>
            <Button
              variant="outline"
              onClick={() => sceneRef.current?.resetView()}
              className="bg-background/80"
            >
              <IconFocusCentered />
              {t("printModel.resetView")}
            </Button>
          </div>
        )}
      </div>
      <p className="text-sm text-foreground/70">{t("printModel.hint")}</p>
      <PrintPartsKey
        entries={entries}
        isBreakoutBoard={isBreakoutBoard}
        selected={activeSelection}
        onSelect={setSelected}
        onPreview={setPreview}
      />
    </div>
  );
}
