import { BrandIcon } from "@/components/brand-icon";
import { SeasonalGarlandStrip } from "@/components/seasonal-decor";
import { AppShellSkeleton } from "@/components/app-shell-skeleton";
import {
  APP_SHELL_SKELETON_DELAY_MS,
  LOADING_LOGO_CYCLE_MS,
} from "@/lib/constants/loading";
import { cn } from "@/lib/utils";
import { useEffect, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";

function HoppingLogo() {
  const [phaseOffsetStyle] = useState(
    () =>
      ({
        "--loading-logo-offset": `-${Math.round(performance.now() % LOADING_LOGO_CYCLE_MS)}ms`,
      }) as CSSProperties,
  );

  return (
    <div aria-hidden style={phaseOffsetStyle}>
      <BrandIcon className="loading-logo size-12 overflow-visible text-loading-logo" />
    </div>
  );
}

export function AppLoadingScreen({
  className,
  onTransitionEnd,
}: {
  className?: string;
  onTransitionEnd?: () => void;
}) {
  const { t } = useTranslation("common");
  const [showsShellSkeleton, setShowsShellSkeleton] = useState(false);

  useEffect(() => {
    const id = setTimeout(
      () => setShowsShellSkeleton(true),
      APP_SHELL_SKELETON_DELAY_MS,
    );
    return () => clearTimeout(id);
  }, []);

  return (
    <div
      className={cn(
        "h-dvh w-dvw flex items-center justify-center relative overflow-hidden",
        showsShellSkeleton ? "bg-sidebar" : "bg-muted",
        className,
      )}
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget) onTransitionEnd?.();
      }}
    >
      {showsShellSkeleton ? (
        <AppShellSkeleton className="absolute inset-0 animate-in fade-in-0 duration-300 motion-reduce:animate-none" />
      ) : (
        <>
          <SeasonalGarlandStrip className="absolute inset-x-0 top-0" />
          <HoppingLogo />
        </>
      )}
      <span role="status" className="sr-only">
        {t("loadingGate.loadingVault")}
      </span>
    </div>
  );
}
