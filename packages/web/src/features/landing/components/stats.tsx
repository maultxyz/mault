import { useLandingStats } from "@/features/landing/api/use-landing-stats";
import type { LandingStatRowProps } from "@/lib/interfaces/landing";
import { useTranslation } from "react-i18next";

function LandingStatRow({ stats }: LandingStatRowProps) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-8 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
      {stats.map((stat) => (
        <div key={stat.key} className="flex flex-col-reverse justify-end gap-1">
          <dt className="text-base text-foreground/75">{stat.label}</dt>
          <dd className="font-heading text-2xl font-semibold tracking-tight tabular-nums">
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
    <LandingStatRow
      stats={platformStats.map((stat) => ({
        key: stat.key,
        label: t(`stats.platform.${stat.key}`),
        value: stat.value,
      }))}
    />
  );
}

export function LandingCommunityStats() {
  const { t } = useTranslation("landing");
  const { communityStats } = useLandingStats();

  return (
    <>
      <h2 id="community-stats-heading" className="sr-only">
        {t("stats.community.heading")}
      </h2>
      <LandingStatRow
        stats={communityStats.map((stat) => ({
          key: stat.key,
          label: t(`stats.community.${stat.key}`),
          value: stat.value,
        }))}
      />
    </>
  );
}
