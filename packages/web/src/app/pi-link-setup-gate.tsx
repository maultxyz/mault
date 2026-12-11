import { useLinkedPiLocalSession } from "@/hooks/use-linked-pi-local-session";
import { isCalibratePath } from "@/lib/calibrate-path";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { loadLinkedPiLocalSession } from "@/lib/linked-pi-local-session";
import { lazyRoute } from "@/lib/route-chunks";
import { loadServerVersion } from "@/lib/server-version";
import { Suspense, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

const PiLinkSetupPage = lazyRoute(() => import("@/app/routes/pi-link-setup"));

export function PiLinkSetupGate() {
  const { pathname, key: locationKey } = useLocation();
  const [piLinked, setPiLinked] = useState<boolean | null>(null);
  const [calibrationUnavailableAt, setCalibrationUnavailableAt] = useState<string | null>(null);
  const linkedPiLocalSession = useLinkedPiLocalSession();
  const onCalibrate = isCalibratePath(pathname);
  const loadsCalibration = piLinked === true && onCalibrate && !linkedPiLocalSession;

  useEffect(() => {
    let cancelled = false;
    void loadServerVersion().then((serverVersion) => {
      if (!cancelled) setPiLinked(serverVersion?.piLinked === true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loadsCalibration) return;
    let cancelled = false;
    void loadLinkedPiLocalSession().then((context) => {
      if (!cancelled && !context) setCalibrationUnavailableAt(locationKey);
    });
    return () => {
      cancelled = true;
    };
  }, [loadsCalibration, locationKey]);

  if (piLinked === null) return null;
  if (!piLinked) return <Outlet />;
  if (onCalibrate && linkedPiLocalSession) return <Outlet />;
  if (onCalibrate && calibrationUnavailableAt !== locationKey) return null;
  if (pathname !== MARKETING_PAGE_PATHS.home)
    return <Navigate to={MARKETING_PAGE_PATHS.home} replace />;
  return (
    <Suspense fallback={null}>
      <PiLinkSetupPage />
    </Suspense>
  );
}
