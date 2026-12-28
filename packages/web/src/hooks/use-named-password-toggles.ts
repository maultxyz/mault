import { PASSWORD_TOGGLE_SELECTOR, VISIBLE_PASSWORD_ICON_SELECTOR } from "@/lib/constants/auth-page";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export function useNamedPasswordToggles() {
  const { t } = useTranslation("common");

  return useCallback(
    (container: HTMLElement | null) => {
      if (!container) return;
      const nameToggles = () => {
        for (const toggle of container.querySelectorAll(PASSWORD_TOGGLE_SELECTOR)) {
          const isPasswordVisible = toggle.querySelector(VISIBLE_PASSWORD_ICON_SELECTOR) !== null;
          const name = t(isPasswordVisible ? "a11y.hidePassword" : "a11y.showPassword");
          if (toggle.getAttribute("aria-label") !== name) toggle.setAttribute("aria-label", name);
        }
      };
      nameToggles();
      const observer = new MutationObserver(nameToggles);
      observer.observe(container, { childList: true, subtree: true });
      return () => observer.disconnect();
    },
    [t],
  );
}
