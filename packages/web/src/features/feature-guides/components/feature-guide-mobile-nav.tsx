import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FeatureGuideNav } from "@/features/feature-guides/components/feature-guide-nav";
import type { FeatureGuideMobileNavProps } from "@/lib/interfaces/feature-guides";
import { IconChevronDown, IconListDetails } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function FeatureGuideMobileNav({
  activeGuideKey,
  availability,
}: FeatureGuideMobileNavProps) {
  const { t } = useTranslation("features");
  const [isOpen, setIsOpen] = useState(false);
  const currentTitle = activeGuideKey
    ? t(`guides.${activeGuideKey}.title`)
    : t("sidebar.allFeatures");

  return (
    <div className="sticky top-14 z-10 -mx-4 border-b bg-background/90 px-4 py-2 md:-mx-8 md:px-8 backdrop-blur-sm lg:hidden">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger
          render={
            <Button variant="outline" className="w-full justify-between">
              <span className="flex min-w-0 items-center gap-2">
                <IconListDetails aria-hidden />
                <span className="truncate">
                  {t("sidebar.current", { title: currentTitle })}
                </span>
              </span>
              <IconChevronDown aria-hidden />
            </Button>
          }
        />
        <PopoverContent
          aria-label={t("sidebar.label")}
          align="start"
          sideOffset={8}
          className="max-h-[70vh] w-[calc(100vw-2rem)] max-w-sm gap-0 overflow-y-auto p-2"
        >
          <nav aria-label={t("sidebar.label")}>
            <FeatureGuideNav
              activeGuideKey={activeGuideKey}
              availability={availability}
              onNavigate={() => setIsOpen(false)}
            />
          </nav>
        </PopoverContent>
      </Popover>
    </div>
  );
}
