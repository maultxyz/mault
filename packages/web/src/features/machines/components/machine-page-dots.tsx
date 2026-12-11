import type { MachinePageDotsProps } from "@/lib/interfaces/machines";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function MachinePageDots({ entries, selectedMachineId, onSelectMachine }: MachinePageDotsProps) {
  const { t } = useTranslation("machines");
  const selectedIndex = entries.findIndex((entry) => entry.id === selectedMachineId);
  if (entries.length < 2) return null;

  return (
    <nav
      aria-label={t("pages.label", { position: selectedIndex + 1, count: entries.length })}
      className="flex justify-center"
    >
      <div className="flex items-center gap-1 rounded-full bg-foreground/6 px-1.5 py-1">
        {entries.map((entry) => {
          const isSelected = entry.id === selectedMachineId;
          return (
            <button
              key={entry.id}
              type="button"
              aria-label={t("pages.goTo", { name: entry.name })}
              aria-current={isSelected ? "page" : undefined}
              onClick={() => onSelectMachine(entry.id)}
              className="flex size-6 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                aria-hidden
                className={cn("size-2 rounded-full", isSelected ? "bg-foreground" : "bg-foreground/40")}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
