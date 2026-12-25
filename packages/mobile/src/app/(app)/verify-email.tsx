import { zodResolver } from "@hookform/resolvers/zod";
import { EMAIL_VERIFICATION_CODE_LENGTH, verifyEmailFormSchema, type VerifyEmailFormValues } from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { TextField } from "@/components/ui/text-field";
import { useToast } from "@/components/ui/toast-provider";
import {
  emailVerificationQueryOptions,
  sendEmailVerificationCode,
  verifyEmailWithCode,
} from "@/features/account/api/email-verification";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { useSession } from "@/lib/auth/session";
import { translateFormErrorMessage } from "@/lib/form-validation";

export default function VerifyEmailScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { user } = useSession();
  const email = user?.email ?? "";
  const form = useForm<VerifyEmailFormValues>({ resolver: zodResolver(verifyEmailFormSchema), defaultValues: { otp: "" } });

  const sendCode = useMutation({
    mutationFn: () => sendEmailVerificationCode(email),
    onSuccess: () => AccessibilityInfo.announceForAccessibility(t("account.verifyEmail.sent", { email })),
  });
  const verify = useMutation({
    mutationFn: ({ otp }: VerifyEmailFormValues) => verifyEmailWithCode(email, otp),
    onSuccess: () => {
      queryClient.setQueryData(emailVerificationQueryOptions(user?.id ?? null, true).queryKey, { isVerified: true });
      showToast({ message: t("account.verifyEmail.verified"), tone: "success" });
      router.back();
    },
    onError: () => form.setError("otp", { message: t("account.verifyEmail.invalidCode") }),
  });
  const submit = form.handleSubmit((values) => verify.mutate(values));

  return (
    <SettingsPage title={t("account.verifyEmail.title")} subtitle={email}>
      <AppText tone="secondary">{t("account.verifyEmail.description", { email })}</AppText>
      {sendCode.isSuccess ? <Callout tone="success" title={t("account.verifyEmail.sent", { email })} /> : null}
      {sendCode.isError ? (
        <Callout tone="destructive" title={t("account.verifyEmail.sendFailed")} error={sendCode.error} />
      ) : null}
      <Button
        variant="secondary"
        icon="send"
        label={t(sendCode.isSuccess ? "account.verifyEmail.resend" : "account.verifyEmail.send")}
        loading={sendCode.isPending}
        disabled={!email}
        onPress={() => sendCode.mutate()}
      />
      <Controller
        control={form.control}
        name="otp"
        render={({ field, fieldState }) => (
          <TextField
            label={t("account.verifyEmail.codeLabel")}
            value={field.value}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            keyboardType="number-pad"
            autoCorrect={false}
            maxLength={EMAIL_VERIFICATION_CODE_LENGTH}
            returnKeyType="done"
            onSubmitEditing={() => void submit()}
            error={translateFormErrorMessage(t, fieldState.error?.message)}
          />
        )}
      />
      <Button label={t("account.verifyEmail.submit")} loading={verify.isPending} disabled={!email} onPress={() => void submit()} />
    </SettingsPage>
  );
}
