import { AuthPage } from "@/components/auth-page";
import { Callout } from "@/components/callout";
import { buttonVariants } from "@/components/ui/button";
import { neon } from "@/lib/auth/client";
import { SIGNED_OUT_PARAM } from "@/lib/constants/auth";
import {
  AUTH_PAGE_LINK_CLASS,
  NEON_AUTH_INPUT_CLASS,
  NEON_AUTH_VIEW_COPY_KEYS,
} from "@/lib/constants/auth-page";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { HOME_PATH } from "@/lib/constants/nav";
import { useNamedPasswordToggles } from "@/hooks/use-named-password-toggles";
import { neonAuthLocalization } from "@/lib/neon-auth-localization";
import { cn } from "@/lib/utils";
import { NEON_SOCIAL_PROVIDERS } from "@magic-vault/shared";
import {
  AuthView,
  NeonAuthUIProvider,
} from "@neondatabase/neon-js/auth/react/ui";
import { Trans, useTranslation } from "react-i18next";
import { Link, useParams, useSearchParams } from "react-router-dom";

export default function NeonAuthPage() {
  const { t } = useTranslation("auth");
  const passwordToggles = useNamedPasswordToggles();
  const { path } = useParams();
  const [searchParams] = useSearchParams();
  const copyKeys =
    NEON_AUTH_VIEW_COPY_KEYS[path as keyof typeof NEON_AUTH_VIEW_COPY_KEYS] ??
    NEON_AUTH_VIEW_COPY_KEYS["sign-in"];
  const showsLegalAgreement =
    IS_HOSTED_INSTANCE && (path === "sign-in" || path === "sign-up");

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
      <AuthPage
        title={t(copyKeys.title)}
        description={t(copyKeys.description)}
        notice={
          path === "sign-in" &&
          searchParams.has(SIGNED_OUT_PARAM) && (
            <Callout variant="warning" title={t("local.signedOutTitle")}>
              {t("local.signedOutDescription")}
            </Callout>
          )
        }
        footer={
          showsLegalAgreement && (
            <p className="text-xs/relaxed text-pretty">
              <Trans
                t={t}
                i18nKey="legalAgreement.description"
                components={{
                  terms: (
                    <Link to={MARKETING_PAGE_PATHS.terms} className="underline underline-offset-2 hover:text-foreground" />
                  ),
                  privacy: (
                    <Link to={MARKETING_PAGE_PATHS.privacy} className="underline underline-offset-2 hover:text-foreground" />
                  ),
                }}
              />
            </p>
          )
        }
      >
        <div ref={passwordToggles}>
          <AuthView
            path={path}
            socialLayout="grid"
            classNames={{
              base: "max-w-none gap-6 rounded-none border-0 bg-transparent py-0 text-foreground shadow-none",
              header: "hidden",
              content: "gap-6 px-0 [&_.grid-cols-2]:gap-1.5",
              continueWith: "gap-3 [&>span]:text-foreground/70",
              separator: "h-px bg-border",
              footer: "justify-start px-0 text-sm text-foreground/75",
              footerLink: cn(AUTH_PAGE_LINK_CLASS, "no-underline"),
              form: {
                base: "gap-4 [&_input+button]:h-full",
                primaryButton: buttonVariants({ variant: "default", size: "marketing-lg" }),
                providerButton: cn(
                  buttonVariants({ variant: "secondary", size: "marketing-lg" }),
                  "shadow-none",
                ),
                input: NEON_AUTH_INPUT_CLASS,
                icon: "size-4",
                forgotPasswordLink: AUTH_PAGE_LINK_CLASS,
                label: "text-sm font-medium",
              },
            }}
          />
        </div>
      </AuthPage>
    </NeonAuthUIProvider>
  );
}
