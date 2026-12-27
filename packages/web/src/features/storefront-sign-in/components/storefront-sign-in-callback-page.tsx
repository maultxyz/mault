import { BrandMark } from "@/components/brand-mark";
import { RouteLoadingFallback } from "@/components/route-loading-fallback";
import { Button } from "@/components/ui/button";
import { openPublicSignIn } from "@/features/public-cards/lib/public-sign-in";
import { redeemStorefrontAuthCode } from "@/features/storefront-sign-in/api/storefront-sign-in";
import { takeStorefrontSignInVerifier } from "@/features/storefront-sign-in/lib/storefront-sign-in-pkce";
import { readStorefrontSignInCallbackFragment } from "@/features/storefront-sign-in/lib/storefront-sign-in-request";
import { saveStorefrontAuthSession } from "@/lib/auth/storefront-session";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { IconArrowLeft, IconLogin2 } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

export function StorefrontSignInCallbackPage() {
  const { t } = useTranslation("auth");
  const navigate = useNavigate();
  const [{ code, returnPath }] = useState(readStorefrontSignInCallbackFragment);
  const [hasFailed, setHasFailed] = useState(!code);
  const hasRedeemedRef = useRef(false);

  useEffect(() => {
    if (hasRedeemedRef.current) return;
    hasRedeemedRef.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    const codeVerifier = takeStorefrontSignInVerifier();
    if (!code || !codeVerifier) {
      queueMicrotask(() => setHasFailed(true));
      return;
    }
    redeemStorefrontAuthCode({ code, codeVerifier })
      .then((session) => {
        saveStorefrontAuthSession(session);
        navigate(returnPath, { replace: true });
      })
      .catch(() => setHasFailed(true));
  }, [code, returnPath, navigate]);

  if (!hasFailed) return <RouteLoadingFallback />;

  return (
    <main
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background p-4 outline-none"
    >
      <BrandMark />
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-card border bg-card p-4 md:p-5">
        <h1 className="font-heading text-lg font-semibold">{t("storefrontSignIn.callbackFailedTitle")}</h1>
        <p role="alert" className="text-sm text-foreground/70">
          {t("storefrontSignIn.callbackFailedDescription")}
        </p>
        <div className="flex flex-col gap-1.5">
          <Button onClick={() => void openPublicSignIn(returnPath, navigate)}>
            <IconLogin2 />
            {t("storefrontSignIn.logInAgain")}
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link to={returnPath} replace />}>
            <IconArrowLeft />
            {t("storefrontSignIn.backToShop")}
          </Button>
        </div>
      </div>
    </main>
  );
}
