import { AuthPage } from "@/components/auth-page";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { FORGOT_PASSWORD_PATH } from "@/lib/constants/auth";
import { AUTH_PAGE_FORM_CLASS, AUTH_PAGE_LINK_CLASS } from "@/lib/constants/auth-page";
import { localPost } from "@/lib/auth/local-api";
import { formValidationMessage, PASSWORD_MIN_LENGTH } from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";

const schema = z
  .object({
    password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, formValidationMessage("passwordTooShort", { min: PASSWORD_MIN_LENGTH })),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: formValidationMessage("passwordMismatch"),
    path: ["confirmPassword"],
  });

export default function AuthResetPasswordPage() {
  const { t } = useTranslation("auth");
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit({ password }: z.infer<typeof schema>) {
    if (!token) return;
    setServerError(null);
    try {
      const res = await localPost<{ success: boolean; message?: string }>(
        "/api/local-auth/reset-password",
        { token, newPassword: password },
      );
      if (!res.success) {
        setServerError(res.message ?? t("local.resetPasswordFailed"));
        return;
      }
      navigate("/auth/sign-in", { replace: true });
    } catch {
      setServerError(t("local.joinUnreachable"));
    }
  }

  return (
    <AuthPage
      title={t("local.resetPasswordTitle")}
      description={token ? t("local.resetPasswordDescription") : t("local.resetPasswordInvalid")}
      footer={
        !token && (
          <Link to={FORGOT_PASSWORD_PATH} className={AUTH_PAGE_LINK_CLASS}>
            {t("local.forgotPasswordTitle")}
          </Link>
        )
      }
    >
      {token && (
        <form onSubmit={form.handleSubmit(onSubmit)} className={AUTH_PAGE_FORM_CLASS}>
          <Field data-invalid={!!form.formState.errors.password}>
            <FieldLabel htmlFor="password">
              {t("local.newPasswordLabel")}
            </FieldLabel>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              autoFocus
              {...form.register("password")}
            />
            <FieldError errors={[form.formState.errors.password]} />
          </Field>
          <Field data-invalid={!!form.formState.errors.confirmPassword}>
            <FieldLabel htmlFor="confirmPassword">
              {t("local.confirmPasswordLabel")}
            </FieldLabel>
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              {...form.register("confirmPassword")}
            />
            <FieldError errors={[form.formState.errors.confirmPassword]} />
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
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting && <IconLoader2 className="animate-spin" />}
            {t("local.resetPasswordSubmit")}
          </Button>
        </form>
      )}
    </AuthPage>
  );
}
