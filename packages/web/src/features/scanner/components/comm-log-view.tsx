import { ScrollArea } from "@/components/ui/scroll-area";
import { CommLogEntries } from "@/features/scanner/components/comm-log-entries";
import { useStickToBottom } from "@/hooks/use-stick-to-bottom";
import type { CommLogViewProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function CommLogView({ entries, className }: CommLogViewProps) {
  const { t } = useTranslation("scanner");
  const viewportRef = useStickToBottom(entries);
  return (
    <ScrollArea
      viewportRef={viewportRef}
      className={cn("rounded-lg bg-foreground/6", className)}
    >
      {entries.length === 0 ? (
        <p className="p-2 text-xs text-foreground/70">
          {t("serial.commLogEmpty")}
        </p>
      ) : (
        <CommLogEntries entries={entries} />
      )}
    </ScrollArea>
  );
}
