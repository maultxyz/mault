import type { TFunction } from "i18next";

export function neonAuthLocalization(t: TFunction<"auth">) {
  return {
    SIGN_IN: t("local.signInTitle"),
    SIGN_IN_ACTION: t("local.signIn"),
    SIGN_IN_DESCRIPTION: t("neon.signInDescription"),
    SIGN_UP: t("local.signUpTitle"),
    SIGN_UP_ACTION: t("local.signUp"),
    SIGN_UP_DESCRIPTION: t("neon.signUpDescription"),
    DONT_HAVE_AN_ACCOUNT: t("local.noAccount"),
    ALREADY_HAVE_AN_ACCOUNT: t("local.haveAccount"),
    OR_CONTINUE_WITH: t("neon.orContinueWith"),
    SIGN_IN_WITH: t("neon.continueWith"),
    EMAIL: t("local.emailLabel"),
    EMAIL_PLACEHOLDER: t("neon.emailPlaceholder"),
    PASSWORD: t("local.passwordLabel"),
    PASSWORD_PLACEHOLDER: t("local.passwordLabel"),
    NAME: t("local.nameLabel"),
    NAME_PLACEHOLDER: t("local.nameLabel"),
    FORGOT_PASSWORD: t("local.forgotPasswordTitle"),
    FORGOT_PASSWORD_LINK: t("local.forgotPassword"),
    FORGOT_PASSWORD_ACTION: t("local.forgotPasswordSubmit"),
    FORGOT_PASSWORD_DESCRIPTION: t("local.forgotPasswordDescription"),
    RESET_PASSWORD: t("local.resetPasswordTitle"),
    RESET_PASSWORD_ACTION: t("local.resetPasswordSubmit"),
    RESET_PASSWORD_DESCRIPTION: t("local.resetPasswordDescription"),
    NEW_PASSWORD: t("local.newPasswordLabel"),
    NEW_PASSWORD_PLACEHOLDER: t("local.newPasswordLabel"),
    CONFIRM_PASSWORD: t("local.confirmPasswordLabel"),
    CONFIRM_PASSWORD_PLACEHOLDER: t("local.confirmPasswordLabel"),
  };
}
