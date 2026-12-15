import { Button } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import type { SettingsJumpListProps } from "@/lib/interfaces/settings-section";
import { scrollElementIntoNearestContainer } from "@/lib/scroll-within-container";
import { useTranslation } from "react-i18next";

export function SettingsJumpList({ items }: SettingsJumpListProps) {
  const { t } = useTranslation("settings");
  const prefersReducedMotion = usePrefersReducedMotion();

  const jumpTo = (id: string) => {
    const section = document.getElementById(id);
    if (!section) return;
    scrollElementIntoNearestContainer(section, prefersReducedMotion ? "auto" : "smooth");
    document.getElementById(`${id}-heading`)?.focus({ preventScroll: true });
  };

  return (
    <nav aria-label={t("jumpList.label")} className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <Button key={item.id} variant="outline" onClick={() => jumpTo(item.id)}>
          {item.label}
        </Button>
      ))}
    </nav>
  );
}
