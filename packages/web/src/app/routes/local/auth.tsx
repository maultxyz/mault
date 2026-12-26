import { HOME_PATH } from "@/lib/constants/nav";
import { AuthPage } from "@/components/auth-page";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { signInLocal, signUpLocal } from "@/lib/auth";
import { authPathReturningTo, safeAuthRedirectPath } from "@/lib/auth-redirect";
import { Callout } from "@/components/callout";
import {
  AUTH_REDIRECT_PARAM,
  FORGOT_PASSWORD_PATH,
  SIGNED_OUT_PARAM,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
} from "@/lib/constants/auth";
import { AUTH_PAGE_FORM_CLASS, AUTH_PAGE_LINK_CLASS } from "@/lib/constants/auth-page";
import { cn } from "@/lib/utils";
import {
  formValidationMessage,
  signUpFormSchema,
  type SignUpFormValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { z } from "zod";

const signInSchema = z.object({
  email: z.string().email(formValidationMessage("emailInvalid")),
  password: z.string().min(1, formValidationMessage("passwordRequired")),
});

export default function AuthLocalPage() {
  const { t } = useTranslation("auth");
  const { path } = useParams();
  const navigate = useNavigate();
  const isSignUp = path === "sign-up";
  const [searchParams] = useSearchParams();
  const redirectPath = safeAuthRedirectPath(searchParams.get(AUTH_REDIRECT_PARAM));
  const [serverError, setServerError] = useState<string | null>(null);

  const signInForm = useForm<z.infer<typeof signInSchema>>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const signUpForm = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  useEffect(() => {
    setServerError(null);
  }, [isSignUp]);

  async function onSignIn(values: z.infer<typeof signInSchema>) {
    setServerError(null);
    const result = await signInLocal(values.email, values.password);
    if (result.error) {
      setServerError(result.error);
      return;
    }
    navigate(redirectPath ?? HOME_PATH, { replace: true });
  }

  async function onSignUp(values: SignUpFormValues) {
    setServerError(null);
    const result = await signUpLocal(
      values.email,
      values.password,
      values.name,
    );
    if (result.error) {
      setServerError(result.error);
      return;
    }
    navigate(redirectPath ?? HOME_PATH, { replace: true });
  }

  return (
    <AuthPage
      title={isSignUp ? t("local.signUpTitle") : t("local.signInTitle")}
      description={isSignUp ? t("local.signUpDescription") : t("local.signInDescription")}
      notice={
        !isSignUp &&
        searchParams.has(SIGNED_OUT_PARAM) && (
          <Callout variant="warning" title={t("local.signedOutTitle")}>
            {t("local.signedOutDescription")}
          </Callout>
        )
      }
      footer={
        <p>
          {isSignUp ? t("local.haveAccount") : t("local.noAccount")}{" "}
          <Link
            to={authPathReturningTo(isSignUp ? SIGN_IN_PATH : SIGN_UP_PATH, redirectPath ?? "")}
            className={AUTH_PAGE_LINK_CLASS}
          >
            {isSignUp ? t("local.signInLink") : t("local.signUpLink")}
          </Link>
        </p>
      }
    >
      {isSignUp ? (
        <form
          onSubmit={signUpForm.handleSubmit(onSignUp)}
          className={AUTH_PAGE_FORM_CLASS}
        >
          <Field data-invalid={!!signUpForm.formState.errors.name}>
            <FieldLabel htmlFor="name">{t("local.nameLabel")}</FieldLabel>
            <Input
              id="name"
              autoComplete="name"
              {...signUpForm.register("name")}
            />
            <FieldError errors={[signUpForm.formState.errors.name]} />
          </Field>
          <Field data-invalid={!!signUpForm.formState.errors.email}>
            <FieldLabel htmlFor="email">{t("local.emailLabel")}</FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              {...signUpForm.register("email")}
            />
            <FieldError errors={[signUpForm.formState.errors.email]} />
          </Field>
          <Field data-invalid={!!signUpForm.formState.errors.password}>
            <FieldLabel htmlFor="password">
              {t("local.passwordLabel")}
            </FieldLabel>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              {...signUpForm.register("password")}
            />
            <FieldError errors={[signUpForm.formState.errors.password]} />
          </Field>
          {serverError && (
            <p role="alert" className="text-sm text-destructive">
              {serverError}
            </p>
          )}
          <Button
            type="submit"
            size="marketing-lg"
            className="w-full"
            disabled={signUpForm.formState.isSubmitting}
          >
            {signUpForm.formState.isSubmitting && <IconLoader2 className="animate-spin" />}
            {t("local.signUp")}
          </Button>
        </form>
      ) : (
        <form
          onSubmit={signInForm.handleSubmit(onSignIn)}
          className={AUTH_PAGE_FORM_CLASS}
        >
          <Field data-invalid={!!signInForm.formState.errors.email}>
            <FieldLabel htmlFor="email">{t("local.emailLabel")}</FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              {...signInForm.register("email")}
            />
            <FieldError errors={[signInForm.formState.errors.email]} />
          </Field>
          <Field data-invalid={!!signInForm.formState.errors.password}>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password">
                {t("local.passwordLabel")}
              </FieldLabel>
              <Link to={FORGOT_PASSWORD_PATH} className={cn(AUTH_PAGE_LINK_CLASS, "text-sm")}>
                {t("local.forgotPassword")}
              </Link>
            </div>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              {...signInForm.register("password")}
            />
            <FieldError errors={[signInForm.formState.errors.password]} />
          </Field>
          {serverError && (
            <p role="alert" className="text-sm text-destructive">
              {serverError}
            </p>
          )}
          <Button
            type="submit"
            size="marketing-lg"
            className="w-full"
            disabled={signInForm.formState.isSubmitting}
          >
            {signInForm.formState.isSubmitting && <IconLoader2 className="animate-spin" />}
            {t("local.signIn")}
          </Button>
        </form>
      )}
    </AuthPage>
  );
}
