import { usePublicShareLinkCredentials } from "@/features/share-links/api/public-share-link-credentials";
import { verifyMonitorLink } from "@/features/collections/api/monitor-links";
import { useSharedSessionMonitor } from "@/features/scanner/api/use-shared-session-monitor";
import { WatchCardBrowser } from "@/features/public-cards/components/watch-card-browser";
import { WatchDisplay } from "@/features/public-cards/components/watch-display";
import { WATCH_DISPLAY_ROUTE_PATH, WATCH_LINK_RECHECK_DELAY_MS } from "@/lib/constants/public-cards";
import { PriceSourceProvider } from "@/hooks/use-price-source";
import { ShareLinkStatusScreen } from "@/features/public-cards/components/share-link-status-screen";
import {
  DEFAULT_ORG_PRICING,
  toConditionMultipliers,
  type OrgPricing,
} from "@magic-vault/shared";
import { publicQueryClient } from "@/lib/query-client";
import type { WatchLinkState } from "@/lib/interfaces/collections";
import type { ShareLinkPageProps } from "@/lib/interfaces/share-links";
import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMatch, useParams } from "react-router-dom";

function WatchPageContent({ subjectParam: givenSubjectParam }: ShareLinkPageProps) {
  const { t } = useTranslation("scanner");
  const params = useParams<{ collectionGuid: string }>();
  const subjectParam = givenSubjectParam ?? params.collectionGuid;
  const isDisplay = !!useMatch(WATCH_DISPLAY_ROUTE_PATH);
  const credentials = usePublicShareLinkCredentials("collection", subjectParam);
  const collectionGuid = credentials.status === "ready" ? credentials.subjectGuid : undefined;
  const token = credentials.status === "ready" ? credentials.token : null;
  const [link, setLink] = useState<WatchLinkState>({ status: "checking" });
  const [checkCount, setCheckCount] = useState(0);

  useEffect(() => {
    if (credentials.status !== "ready") {
      setLink({ status: credentials.status });
      return;
    }
    if (!token || !collectionGuid) {
      setLink({ status: "invalid" });
      return;
    }
    let cancelled = false;
    let recheckTimer: number | undefined;
    verifyMonitorLink(token)
      .then((result) => {
        if (cancelled) return;
        setLink(
          result.success && result.data?.collectionGuid === collectionGuid
            ? { status: "valid", info: result.data }
            : { status: "invalid" },
        );
      })
      .catch(() => {
        if (cancelled) return;
        setLink((current) =>
          current.status === "valid" && current.info.collectionGuid === collectionGuid
            ? current
            : { status: "failed" },
        );
        recheckTimer = window.setTimeout(
          () => setCheckCount((n) => n + 1),
          WATCH_LINK_RECHECK_DELAY_MS,
        );
      });
    return () => {
      cancelled = true;
      window.clearTimeout(recheckTimer);
    };
  }, [credentials.status, token, collectionGuid, checkCount]);

  const session = useSharedSessionMonitor(
    link.status === "valid" ? collectionGuid : undefined,
    token,
  );
  const linkInfo = link.status === "valid" ? link.info : undefined;
  const pricing = useMemo<OrgPricing>(
    () => ({
      source: linkInfo?.priceSource ?? DEFAULT_ORG_PRICING.source,
      conditionMultipliers: toConditionMultipliers(
        linkInfo?.conditionMultipliers,
      ),
    }),
    [linkInfo?.priceSource, linkInfo?.conditionMultipliers],
  );

  useEffect(() => {
    if (session.status === "error") setCheckCount((n) => n + 1);
  }, [session.status]);

  if (link.status !== "valid") {
    return (
      <ShareLinkStatusScreen
        status={link.status}
        invalidTitle={t("watchPage.invalidTitle")}
        invalidDescription={t("watchPage.invalidDescription")}
        onRetry={() => {
          setLink({ status: "checking" });
          credentials.retry();
          setCheckCount((n) => n + 1);
        }}
      />
    );
  }

  return (
    <QueryClientProvider client={publicQueryClient}>
      <PriceSourceProvider value={pricing}>
        {isDisplay ? (
          <WatchDisplay
            token={token ?? ""}
            collectionGuid={collectionGuid ?? ""}
            collectionName={link.info.collectionName}
            browseShortUrl={link.info.shortUrl}
            session={session}
          />
        ) : (
          <WatchCardBrowser
            token={token ?? ""}
            collectionGuid={collectionGuid ?? ""}
            collectionName={link.info.collectionName}
            purpose={link.info.purpose}
            requiresGuestContact={link.info.requiresGuestContact !== false}
            requiresGuestAccount={link.info.requiresGuestAccount === true}
            showsStats={link.info.showsStats !== false}
            session={session}
          />
        )}
      </PriceSourceProvider>
    </QueryClientProvider>
  );
}

export default function WatchPage(props: ShareLinkPageProps) {
  return (
    <QueryClientProvider client={publicQueryClient}>
      <WatchPageContent {...props} />
    </QueryClientProvider>
  );
}
