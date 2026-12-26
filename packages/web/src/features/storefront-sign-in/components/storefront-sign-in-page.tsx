import { BrandMark } from "@/components/brand-mark";
import { Callout } from "@/components/callout";
import { RouteLoadingFallback } from "@/components/route-loading-fallback";
import { Button } from "@/components/ui/button";
import { orgStorefrontQueryOptions } from "@/features/org-profile/api/org-storefront";
import { requestStorefrontAuthCode } from "@/features/storefront-sign-in/api/storefront-sign-in";
import {
  hasConsentedToStorefront,
  rememberStorefrontConsent,
} from "@/features/storefront-sign-in/lib/storefront-sign-in-consent";
import { isPageFramed } from "@/features/storefront-sign-in/lib/storefront-sign-in-request";
import { useAuthSession } from "@/lib/auth";
import { signInPathReturningTo } from "@/lib/auth-redirect";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import {
  safeStorefrontReturnPath,
  STOREFRONT_AUTH_CODE_CHALLENGE_PATTERN,
  STOREFRONT_SIGN_IN_CALLBACK_PATH,
  STOREFRONT_SIGN_IN_CHALLENGE_PARAM,
  STOREFRONT_SIGN_IN_CODE_PARAM,
  STOREFRONT_SIGN_IN_ORIGIN_PARAM,
  STOREFRONT_SIGN_IN_RETURN_PARAM,
  storefrontOriginHostname,
} from "@magic-vault/shared";
import { IconArrowLeft, IconLogin2 } from "@tabler/icons-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

export function StorefrontSignInPage() {
  const { t } = useTranslation("auth");
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const origin = searchParams.get(STOREFRONT_SIGN_IN_ORIGIN_PARAM) ?? "";
  const challenge = searchParams.get(STOREFRONT_SIGN_IN_CHALLENGE_PARAM) ?? "";
  const returnPath = safeStorefrontReturnPath(searchParams.get(STOREFRONT_SIGN_IN_RETURN_PARAM)) ?? "/";
  const hostname = storefrontOriginHostname(origin);
  const isValidRequest =
    !!hostname && STOREFRONT_AUTH_CODE_CHALLENGE_PATTERN.test(challenge) && !isPageFramed();
  const { data: session, isPending: isSessionPending } = useAuthSession();
  const user = session?.user ?? null;
  const storefront = useQuery({
    ...orgStorefrontQueryOptions(hostname ?? ""),
    enabled: isValidRequest && !!user,
  });
  const supportsSignIn = !!storefront.data?.supportsSignIn;
  const continueToStorefront = useMutation({
    mutationFn: async () => {
      const code = await requestStorefrontAuthCode({ origin, codeChallenge: challenge });
      rememberStorefrontConsent(origin);
      const fragment = new URLSearchParams({
        [STOREFRONT_SIGN_IN_CODE_PARAM]: code,
        [STOREFRONT_SIGN_IN_RETURN_PARAM]: returnPath,
      });
      window.location.assign(`${origin}${STOREFRONT_SIGN_IN_CALLBACK_PATH}#${fragment}`);
    },
  });
  const hasAutoContinuedRef = useRef(false);

  useEffect(() => {
    if (!isValidRequest || isSessionPending || user) return;
    navigate(signInPathReturningTo(`${location.pathname}${location.search}`), { replace: true });
  }, [isValidRequest, isSessionPending, user, navigate, location.pathname, location.search]);

  useEffect(() => {
    if (!supportsSignIn || hasAutoContinuedRef.current || !hasConsentedToStorefront(origin)) return;
    hasAutoContinuedRef.current = true;
    continueToStorefront.mutate();
  }, [supportsSignIn, origin, continueToStorefront]);

  const isUnavailable = !isValidRequest || storefront.isError || (storefront.isSuccess && !supportsSignIn);
  if (!isUnavailable && (isSessionPending || !user || storefront.isPending)) return <RouteLoadingFallback />;

  const shopName = storefront.data?.name || hostname || "";
  return (
    <main
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background p-4 outline-none"
    >
      <BrandMark />
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-card border bg-card p-4 md:p-5">
        {isUnavailable ? (
          <>
            <h1 className="font-heading text-lg font-semibold">{t("storefrontSignIn.unavailableTitle")}</h1>
            <p className="text-sm text-foreground/70">{t("storefrontSignIn.unavailableDescription")}</p>
            <Button variant="outline" nativeButton={false} render={<Link to="/" />}>
              <IconArrowLeft />
              {t("storefrontSignIn.goToMault")}
            </Button>
          </>
        ) : (
          <>
            <h1 className="font-heading text-lg font-semibold">
              {t("storefrontSignIn.title", { name: shopName })}
            </h1>
            <p className="text-sm text-foreground/70">
              {t("storefrontSignIn.description", {
                name: shopName,
                hostname,
                account: user?.name || user?.email || "",
              })}
            </p>
            {continueToStorefront.isError && (
              <Callout variant="error">
                {t("storefrontSignIn.failed")}
              </Callout>
            )}
            <div className="flex flex-col gap-1.5">
              <Button
                onClick={() => continueToStorefront.mutate()}
                disabled={continueToStorefront.isPending}
              >
                <IconLogin2 />
                {t("storefrontSignIn.continue", { hostname })}
              </Button>
              <Button
                variant="outline"
                onClick={() => window.location.assign(`${origin}${returnPath}`)}
              >
                <IconArrowLeft />
                {t("storefrontSignIn.cancel")}
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
