import { Trans, useTranslation } from "react-i18next";
import { useLandingStats } from "@/features/landing/api/use-landing-stats";

export function LandingPlatformStats() {
  const { t } = useTranslation("landing");
  const { platformStats } = useLandingStats();

  return (
    <dl className="mx-auto grid w-full max-w-3xl grid-cols-3 md:gap-6">
      {platformStats.map((stat) => (
        <div key={stat.key} className="flex flex-col items-center gap-1.5 px-2 text-center md:px-5">
          <dt className="text-sm text-foreground/70">
            {t(`stats.platform.${stat.key}`)}
          </dt>
          <dd className="order-first text-3xl font-heading font-semibold tracking-tight tabular-nums md:text-4xl">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function LandingCommunityStats() {
  const { t } = useTranslation("landing");
  const { communityStats } = useLandingStats();
  const emphasizedNumber = <span className="font-heading font-semibold text-foreground tabular-nums" />;

  return (
    <p className="mx-auto max-w-2xl text-center text-base/relaxed text-balance text-foreground/70 md:text-lg/relaxed">
      <Trans
        t={t}
        i18nKey="stats.community.summary"
        values={{ scanned: communityStats.totalScanned, value: communityStats.totalCardValue }}
        components={{ scanned: emphasizedNumber, value: emphasizedNumber }}
      />
    </p>
  );
}
