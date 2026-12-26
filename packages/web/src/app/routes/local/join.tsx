import { AuthPage } from "@/components/auth-page";
import { HOME_PATH } from "@/lib/constants/nav";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuthSession, savePendingInviteToken } from "@/lib/auth";
import { localPost } from "@/lib/auth/local-api";
import { IconLoader2 } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";

export default function AuthJoinPage() {
  const { t } = useTranslation("auth");
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const orgName = searchParams.get("org");
  const { data, isPending } = useAuthSession();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const startedAttempt = useRef<string | null>(null);
  const isSignedIn = !!data?.user;

  useEffect(() => {
    if (!token || isPending || !isSignedIn) return;
    const attemptKey = `${token}:${attempt}`;
    if (startedAttempt.current === attemptKey) return;
    startedAttempt.current = attemptKey;
    setError(null);
    setAccepting(true);
    localPost<{ success: boolean; message?: string }>(
      "/api/local-auth/invites/accept",
      { token },
    )
      .then((res) => {
        if (!res.success) {
          setError(res.message ?? t("local.joinFailed"));
          setAccepting(false);
          return;
        }
        navigate(HOME_PATH, { replace: true });
      })
      .catch(() => {
        setError(t("local.joinUnreachable"));
        setAccepting(false);
      });
  }, [token, isPending, isSignedIn, attempt, navigate, t]);

  function goToAuth(path: "sign-in" | "sign-up") {
    if (token) savePendingInviteToken(token);
    navigate(`/auth/${path}`);
  }

  return (
    <AuthPage>
      <Card className="w-full max-w-sm border">
        <CardHeader>
          <CardTitle>
            <h1>
              {orgName ? t("local.joinTitleWithOrg", { org: orgName }) : t("local.joinTitle")}
            </h1>
          </CardTitle>
          <CardDescription role="status">
            {!token
              ? t("local.joinInvalid")
              : error
                ? error
                : t("local.joinDescription")}
          </CardDescription>
        </CardHeader>
        {token && !error && (
          <CardContent>
            {isPending || accepting ? (
              <div className="flex justify-center py-4">
                <IconLoader2 className="animate-spin text-foreground/70" />
              </div>
            ) : !isSignedIn ? (
              <CardFooter className="flex flex-col gap-1.5 px-0">
                <Button className="w-full" onClick={() => goToAuth("sign-in")}>
                  {t("local.signIn")}
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => goToAuth("sign-up")}
                >
                  {t("local.signUp")}
                </Button>
              </CardFooter>
            ) : null}
          </CardContent>
        )}
        {token && error && (
          <CardContent>
            <Button className="w-full" onClick={() => setAttempt((current) => current + 1)}>
              {t("common:a11y.retry")}
            </Button>
          </CardContent>
        )}
      </Card>
    </AuthPage>
  );
}
