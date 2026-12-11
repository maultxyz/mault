import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { useMachineLabels } from "@/features/machines/api/use-machine-labels";
import { MachineCameraView } from "@/features/machines/components/machine-camera-view";
import { RaspberryPiRunSummary } from "@/features/raspberry-pis/components/raspberry-pi-run-summary";
import { raspberryPiPagePath } from "@/lib/constants/raspberry-pis";
import type { RaspberryPiHubCardProps } from "@/lib/interfaces/raspberry-pis";
import { machineShowsLiveCamera, raspberryPiHubStatus } from "@magic-vault/shared";
import { IconAlertTriangle, IconChevronRight, IconPlayerPlay } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function RaspberryPiHubCard({ entry, onStartRun }: RaspberryPiHubCardProps) {
  const { t } = useTranslation("machines");
  const { statusLabel } = useMachineLabels();
  const { host, machine } = entry;
  const statusKey = raspberryPiHubStatus(host, machine);
  const headingId = `raspberry-pi-hub-${host.guid}`;

  return (
    <article aria-labelledby={headingId} className="flex min-w-0 flex-col gap-3 rounded-card bg-card p-3 md:gap-2">
      <h2 id={headingId} className="truncate text-sm font-semibold">
        <Link to={raspberryPiPagePath(host.guid)} className="hover:underline">
          {host.name}
        </Link>
      </h2>
      {machine && machineShowsLiveCamera(machine) && <MachineCameraView machine={machine} />}
      <RaspberryPiRunSummary host={host} machine={machine} />
      {machine?.attention && (
        <Callout variant="error" icon={IconAlertTriangle} title={statusLabel(machine)}>
          {machine.attention.detail}
        </Callout>
      )}
      <div className="flex flex-wrap gap-1.5">
        {statusKey === "idle" && (
          <Button type="button" onClick={() => onStartRun(host)}>
            <IconPlayerPlay />
            {t("hub.run.open")}
          </Button>
        )}
        <Button variant="outline" nativeButton={false} render={<Link to={raspberryPiPagePath(host.guid)} />}>
          {t("hub.open", { name: host.name })}
          <IconChevronRight />
        </Button>
      </div>
    </article>
  );
}
