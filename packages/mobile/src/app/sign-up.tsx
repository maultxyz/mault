import { zodResolver } from "@hookform/resolvers/zod";
import { signUpFormSchema, type SignUpFormValues } from "@magic-vault/shared";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Platform, type TextInputInstance, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { TextField } from "@/components/ui/text-field";
import { LegalAgreementLinks } from "@/features/account/components/legal-agreement-links";
import { signUp } from "@/lib/auth/session";
import { VERIFY_EMAIL_ERROR } from "@/lib/constants/auth";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";

export default function SignUpScreen() {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [emailAwaitingVerification, setEmailAwaitingVerification] = useState<string | null>(null);
  const emailInputRef = useRef<TextInputInstance>(null);
  const passwordInputRef = useRef<TextInputInstance>(null);
  const { control, handleSubmit, formState } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    const result = await signUp(values.name, values.email, values.password);
    if (!result.error) return;
    if (result.error === VERIFY_EMAIL_ERROR) {
      setEmailAwaitingVerification(values.email.trim());
      return;
    }
    setError(t(`auth.errors.${result.error}`, { defaultValue: t("auth.errors.sign-up-failed") }));
  });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen
        edges={["top", "bottom"]}
        header={<PageHeader title={t("auth.signUp.title")} onBack={() => router.back()} />}
      >
        {emailAwaitingVerification ? (
          <View style={{ gap: SPACING.lg }}>
            <Callout
              tone="success"
              title={t("auth.signUp.verifyEmailTitle")}
              description={t("auth.signUp.verifyEmailDescription", { email: emailAwaitingVerification })}
            />
            <Button size="lg" label={t("auth.signUp.backToSignIn")} onPress={() => router.back()} />
          </View>
        ) : (
          <View style={{ gap: SPACING.lg }}>
            {error ? <Callout tone="destructive" title={t("auth.signUp.failed")} description={error} /> : null}
            <Controller
              control={control}
              name="name"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("auth.signUp.name")}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={translateFormErrorMessage(t, fieldState.error?.message)}
                  autoComplete="name"
                  textContentType="name"
                  autoCapitalize="words"
                  returnKeyType="next"
                  onSubmitEditing={() => emailInputRef.current?.focus()}
                />
              )}
            />
            <Controller
              control={control}
              name="email"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("auth.email")}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={translateFormErrorMessage(t, fieldState.error?.message)}
                  inputRef={emailInputRef}
                  autoComplete="email"
                  textContentType="emailAddress"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                />
              )}
            />
            <Controller
              control={control}
              name="password"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("auth.password")}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={translateFormErrorMessage(t, fieldState.error?.message)}
                  inputRef={passwordInputRef}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  secureTextEntry
                  autoCapitalize="none"
                  returnKeyType="go"
                  onSubmitEditing={onSubmit}
                />
              )}
            />
            <Button
              label={t("auth.signUp.submit")}
              size="lg"
              loading={formState.isSubmitting}
              disabled={formState.isSubmitting}
              onPress={onSubmit}
            />
            <LegalAgreementLinks />
          </View>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
