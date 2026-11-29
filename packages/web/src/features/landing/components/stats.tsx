import { useTranslation } from "react-i18next";
import { LANDING_STAT_DIVIDER_CLASS } from "@/lib/constants/landing";
import type { LandingStatRowProps } from "@/lib/interfaces/landing";
import { cn } from "@/lib/utils";
import { useLandingStats } from "@/features/landing/api/use-landing-stats";

function LandingStatRow({ stats, phoneColumnsClassName, isEmphasized }: LandingStatRowProps) {
  return (
    <dl className={cn("grid gap-x-2 gap-y-4 md:flex md:justify-center", phoneColumnsClassName)}>
      {stats.map((stat) => (
        <div
          key={stat.key}
          className={cn("relative flex flex-col items-center gap-1 text-center md:px-8", LANDING_STAT_DIVIDER_CLASS)}
        >
          <dt className="text-sm text-foreground/70">{stat.label}</dt>
          <dd
            className={cn(
              "order-first font-heading text-3xl font-semibold tracking-tight tabular-nums md:text-4xl",
              isEmphasized ? "text-primary" : "text-foreground",
            )}
          >
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function LandingPlatformStats() {
  const { t } = useTranslation("landing");
  const { platformStats } = useLandingStats();

  return (
    <div className="mx-auto w-full max-w-3xl px-4">
      <LandingStatRow
        phoneColumnsClassName="grid-cols-3"
        isEmphasized={false}
        stats={platformStats.map((stat) => ({
          key: stat.key,
          label: t(`stats.platform.${stat.key}`),
          value: stat.value,
        }))}
      />
    </div>
  );
}

export function LandingCommunityStats() {
  const { t } = useTranslation("landing");
  const { communityStats } = useLandingStats();

  return (
    <section
      aria-labelledby="community-stats-heading"
      className="mx-auto w-full max-w-3xl px-4"
    >
      <h2
        id="community-stats-heading"
        className="mb-4 text-center font-heading text-sm font-medium text-foreground/70"
      >
        {t("stats.community.heading")}
      </h2>
      <LandingStatRow
        phoneColumnsClassName="grid-cols-2"
        isEmphasized
        stats={communityStats.map((stat) => ({
          key: stat.key,
          label: t(`stats.community.${stat.key}`),
          value: stat.value,
        }))}
      />
    </section>
  );
}
