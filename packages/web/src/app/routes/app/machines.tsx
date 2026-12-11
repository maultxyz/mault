import { EmptyState } from "@/components/empty-state";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { useMachinesPageEntries } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import { LinkedPiMachinePanel } from "@/features/raspberry-pis/components/linked-pi-machine-panel";
import { MACHINES_SELECTED_MACHINE_PARAM } from "@/lib/constants/machines";
import { MachinePageDots } from "@/features/machines/components/machine-page-dots";
import { MachinePanel } from "@/features/machines/components/machine-panel";
import { MachinePicker } from "@/features/machines/components/machine-picker";
import { Button } from "@/components/ui/button";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { HOME_PATH, MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { IconDeviceDesktopAnalytics } from "@tabler/icons-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useSearchParams } from "react-router-dom";

function MobileMachinesPager() {
  const entries = useMachinesPageEntries();
  const [searchParams] = useSearchParams();
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(
    searchParams.get(MACHINES_SELECTED_MACHINE_PARAM),
  );
  const pagerRef = useRef<HTMLDivElement>(null);
  const hasScrolledToRequested = useRef(false);
  const selectedId =
    entries.find((entry) => entry.id === selectedMachineId)?.id ??
    entries[0]?.id ??
    "";

  const showMachine = useCallback(
    (machineId: string) => {
      setSelectedMachineId(machineId);
      const index = entries.findIndex((entry) => entry.id === machineId);
      const pager = pagerRef.current;
      if (!pager || index < 0) return;
      pager.scrollTo({ left: index * pager.clientWidth, behavior: "smooth" });
    },
    [entries],
  );

  useEffect(() => {
    if (hasScrolledToRequested.current) return;
    const index = entries.findIndex((entry) => entry.id === selectedMachineId);
    const pager = pagerRef.current;
    if (!pager || index < 0) return;
    hasScrolledToRequested.current = true;
    pager.scrollTo({ left: index * pager.clientWidth });
  }, [entries, selectedMachineId]);

  useEffect(() => {
    const pager = pagerRef.current;
    if (!pager) return;
    const syncSelectedPage = () => {
      const index = Math.round(pager.scrollLeft / Math.max(pager.clientWidth, 1));
      const entry = entries[index];
      if (entry) setSelectedMachineId(entry.id);
    };
    pager.addEventListener("scroll", syncSelectedPage, { passive: true });
    return () => pager.removeEventListener("scroll", syncSelectedPage);
  }, [entries]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-4 pt-3 pb-2">
        <MachinePicker
          entries={entries}
          selectedMachineId={selectedId}
          onSelectMachine={showMachine}
        />
      </div>
      <div
        ref={pagerRef}
        className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {entries.map((entry) => (
          <div
            key={entry.id}
            className={cn(
              "w-full shrink-0 snap-start overflow-y-auto px-4 pb-4",
              MOBILE_NAV_SCROLL_PADDING_CLASS,
            )}
          >
            {entry.host ? (
              <LinkedPiMachinePanel host={entry.host} machine={entry.machine} />
            ) : entry.machine ? (
              <MachinePanel machine={entry.machine} />
            ) : null}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--mobile-nav-space,0px)+0.75rem)] flex justify-center">
        <div className="pointer-events-auto">
          <MachinePageDots
            entries={entries}
            selectedMachineId={selectedId}
            onSelectMachine={showMachine}
          />
        </div>
      </div>
    </div>
  );
}

export default function MachinesPage() {
  const { t } = useTranslation("machines");
  const isMobile = useIsMobile();
  const entries = useMachinesPageEntries();

  const emptyState = (
    <EmptyState
      icon={IconDeviceDesktopAnalytics}
      title={t("empty.title")}
      description={t("empty.description")}
      className="m-4"
      action={
        IS_HOSTED_INSTANCE ? (
          <Button variant="secondary" nativeButton={false} role="link" render={<Link to={SETTINGS_PATHS["raspberry-pis"]} />}>
            {t("raspberryPis")}
          </Button>
        ) : undefined
      }
    />
  );

  if (!isMobile) return <Navigate to={HOME_PATH} replace />;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <MobilePageHeader title={t("title")} titleVisuallyHidden />
      {entries.length === 0 ? emptyState : <MobileMachinesPager />}
    </div>
  );
}
