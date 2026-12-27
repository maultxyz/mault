import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { claimOutgoingTradeOffersOnce } from "@/features/trade-offers/api/outgoing-trade-offers";
import { useAuthSession } from "@/lib/auth";
import { openPublicSignIn } from "@/features/public-cards/lib/public-sign-in";
import { IS_ORG_STOREFRONT_HOST } from "@/lib/constants/org-domains";
import type { GuestAccountNoticeProps } from "@/lib/interfaces/public-cards";
import { IconLogin2, IconUserCheck } from "@tabler/icons-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

export function GuestAccountNotice({
  kind,
  isAccountRequired,
  onBeforeSignIn,
}: GuestAccountNoticeProps) {
  const { t } = useTranslation("cards");
  const location = useLocation();
  const navigate = useNavigate();
  const { data, isPending } = useAuthSession();
  const signedInUser = data?.user ?? null;
  const signedInUserId = signedInUser?.id ?? null;

  useEffect(() => {
    if (kind === "tradeOffers" && signedInUserId && !IS_ORG_STOREFRONT_HOST) {
      void claimOutgoingTradeOffersOnce(signedInUserId);
    }
  }, [kind, signedInUserId]);

  if (isPending) return null;

  if (signedInUser) {
    return (
      <p className="flex items-start gap-1.5 text-xs text-foreground/70">
        <IconUserCheck aria-hidden className="mt-px size-3.5 shrink-0" />
        <span>
          {t("publicBrowse.signedInAs", { name: signedInUser.name || signedInUser.email })}{" "}
          {t(`${kind}.account.signedInHint`)}
        </span>
      </p>
    );
  }

  const signIn = () => {
    onBeforeSignIn?.();
    void openPublicSignIn(`${location.pathname}${location.search}`, navigate);
  };

  if (!isAccountRequired) {
    return (
      <p className="text-xs text-foreground/70">
        {t(`${kind}.account.logInHint`)}{" "}
        <button
          type="button"
          className="cursor-pointer rounded-sm font-medium text-primary underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={signIn}
        >
          {t("publicBrowse.logIn")}
        </button>
      </p>
    );
  }

  return (
    <Callout
      variant="warning"
      action={
        <Button type="button" variant="outline" onClick={signIn}>
          <IconLogin2 />
          {t("publicBrowse.logIn")}
        </Button>
      }
    >
      {t(`${kind}.account.logInRequiredHint`)}
    </Callout>
  );
}
