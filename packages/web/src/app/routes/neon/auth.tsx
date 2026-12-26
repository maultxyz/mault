import { HOME_PATH } from "@/lib/constants/nav";
import { AuthPage } from "@/components/auth-page";
import { neon } from "@/lib/auth/client";
import { NEON_SOCIAL_PROVIDERS } from "@magic-vault/shared";
import {
  AuthView,
  NeonAuthUIProvider,
} from "@neondatabase/neon-js/auth/react/ui";
import { useTranslation } from "react-i18next";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Callout } from "@/components/callout";
import { SIGNED_OUT_PARAM } from "@/lib/constants/auth";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { neonAuthLocalization } from "@/lib/neon-auth-localization";

export default function NeonAuthPage() {
  const { t } = useTranslation("auth");
  const { path } = useParams();
  const [searchParams] = useSearchParams();
  const headingKey =
    path === "sign-up"
      ? "local.signUpTitle"
      : path === "forgot-password"
        ? "local.forgotPasswordTitle"
        : path === "reset-password"
          ? "local.resetPasswordTitle"
          : "local.signInTitle";

  return (
    <NeonAuthUIProvider
      defaultTheme="system"
      authClient={neon.auth}
      baseURL={window.location.origin}
      redirectTo={HOME_PATH}
      account={{
        basePath: "/app/account",
      }}
      social={{ providers: [...NEON_SOCIAL_PROVIDERS] }}
      localization={neonAuthLocalization(t)}
    >
      <AuthPage>
        <h1 className="sr-only">{t(headingKey)}</h1>
        {path === "sign-in" && searchParams.has(SIGNED_OUT_PARAM) ? (
          <Callout variant="warning" title={t("local.signedOutTitle")} className="w-full max-w-sm">
            {t("local.signedOutDescription")}
          </Callout>
        ) : null}
        <AuthView
          path={path}
          socialLayout="vertical"
          classNames={{
            base: "shadow-none border bg-card text-card-foreground gap-4 overflow-hidden rounded-card py-6 text-sm/relaxed has-[>img:first-child]:pt-0 data-[size=sm]:gap-3 data-[size=sm]:py-3 *:[img:first-child]:rounded-t-card *:[img:last-child]:rounded-b-card group/card flex flex-col",
            content: "px-6 group-data-[size=sm]/card:px-3",
            header:
              "gap-1 rounded-t-lg px-6 group-data-[size=sm]/card:px-3 [.border-b]:pb-4 group-data-[size=sm]/card:[.border-b]:pb-3 group/card-header @container/card-header grid auto-rows-min items-start has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto]",
            title: "font-heading text-xl font-semibold tracking-tight",
            description:
              "text-foreground/70 text-sm/relaxed md:text-sm/relaxed",
            footer: "text-sm",
            form: {
              base: "gap-4",
              button:
                "focus-visible:border-ring focus-visible:ring-ring/30 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 rounded-lg border border-transparent bg-clip-padding text-sm font-medium focus-visible:ring-2 aria-invalid:ring-2 [&_svg:not([class*='size-'])]:size-4 inline-flex items-center justify-center whitespace-nowrap transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none shrink-0 [&_svg]:shrink-0 outline-none group/button select-none bg-primary text-primary-foreground hover:bg-primary-hover h-11 md:h-8 gap-2 px-3 text-sm has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-4",
              input:
                "bg-card dark:bg-border/30 border-input focus-visible:border-ring focus-visible:ring-ring/30 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 h-11 md:h-8 rounded-lg border px-3 py-1 text-base transition-colors file:h-6 file:text-xs/relaxed file:font-medium focus-visible:ring-[2px] aria-invalid:ring-[2px] md:text-sm file:text-foreground placeholder:text-muted-foreground w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
              outlineButton:
                "border-input bg-card text-foreground hover:bg-foreground/6 dark:bg-border/30 dark:hover:bg-border/50",
              icon: "size-4",
              forgotPasswordLink:
                "text-sm text-primary hover:underline md:text-sm",
              label: "text-sm font-medium md:text-sm",
            },
          }}
        />
        {IS_HOSTED_INSTANCE && (path === "sign-in" || path === "sign-up") ? (
          <div className="flex w-full max-w-sm flex-col items-center gap-2 text-center text-xs text-balance text-foreground/70">
            <p>{t("legalAgreement.description")}</p>
            <p className="flex gap-4">
              <Link to={MARKETING_PAGE_PATHS.terms} className="text-primary hover:underline">
                {t("legalAgreement.terms")}
              </Link>
              <Link to={MARKETING_PAGE_PATHS.privacy} className="text-primary hover:underline">
                {t("legalAgreement.privacy")}
              </Link>
            </p>
          </div>
        ) : null}
      </AuthPage>
    </NeonAuthUIProvider>
  );
}
