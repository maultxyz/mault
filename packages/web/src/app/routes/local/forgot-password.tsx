import { AuthPage } from "@/components/auth-page";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SIGN_IN_PATH } from "@/lib/constants/auth";
import { AUTH_PAGE_FORM_CLASS, AUTH_PAGE_LINK_CLASS } from "@/lib/constants/auth-page";
import { localPost } from "@/lib/auth/local-api";
import { formValidationMessage } from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { z } from "zod";

const schema = z.object({ email: z.string().email(formValidationMessage("emailInvalid")) });

export default function AuthForgotPasswordPage() {
  const { t } = useTranslation("auth");
  const [sent, setSent] = useState(false);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  async function onSubmit({ email }: z.infer<typeof schema>) {
    await localPost("/api/local-auth/forgot-password", { email }).catch(() => {});
    setSent(true);
  }

  return (
    <AuthPage
      title={t("local.forgotPasswordTitle")}
      description={sent ? t("local.forgotPasswordSent") : t("local.forgotPasswordDescription")}
      announcesDescription
      footer={
        <Link to={SIGN_IN_PATH} className={AUTH_PAGE_LINK_CLASS}>
          {t("local.signInLink")}
        </Link>
      }
    >
      {!sent && (
        <form onSubmit={form.handleSubmit(onSubmit)} className={AUTH_PAGE_FORM_CLASS}>
          <Field data-invalid={!!form.formState.errors.email}>
            <FieldLabel htmlFor="email">{t("local.emailLabel")}</FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              autoFocus
              {...form.register("email")}
            />
            <FieldError errors={[form.formState.errors.email]} />
          </Field>
          <Button
            type="submit"
            size="marketing-lg"
            className="w-full"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting && <IconLoader2 className="animate-spin" />}
            {t("local.forgotPasswordSubmit")}
          </Button>
        </form>
      )}
    </AuthPage>
  );
}
