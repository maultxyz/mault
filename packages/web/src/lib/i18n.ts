import { ROUTE_LOADED_NAMESPACES } from "@/lib/constants/i18n-namespaces";
import { SUPPORTED_LANGUAGES } from "@/lib/constants/languages";
import { LANGUAGE_STORAGE_KEY } from "@/lib/constants/storage-keys";
import { formatCompactNumber } from "@magic-vault/shared";
import i18n, { type BackendModule } from "i18next";
import { initReactI18next } from "react-i18next";
import type { SupportedLanguage } from "@/lib/interfaces/languages";

const NAMESPACE_FILE_NAMES: Record<string, string> = {
  chromeExtension: "chrome-extension",
  discordBot: "discord-bot",
  matchValidations: "match-validations",
  mobileApp: "mobile-app",
};

const localeModules = import.meta.glob<{ default: Record<string, unknown> }>(
  "../locales/*/*.json",
);

const FILE_NAME_TO_NAMESPACE = Object.fromEntries(
  Object.entries(NAMESPACE_FILE_NAMES).map(([ns, fileName]) => [fileName, ns]),
);

export const ALL_NAMESPACES = Object.keys(localeModules)
  .filter((path) => path.startsWith("../locales/en/"))
  .map((path) => path.slice("../locales/en/".length, -".json".length))
  .map((fileName) => FILE_NAME_TO_NAMESPACE[fileName] ?? fileName);

export const APP_SHELL_NAMESPACES = ALL_NAMESPACES.filter(
  (namespace) => !ROUTE_LOADED_NAMESPACES.includes(namespace),
);

const lazyJsonBackend: BackendModule = {
  type: "backend",
  init() {},
  read(language, namespace, callback) {
    const fileName = NAMESPACE_FILE_NAMES[namespace] ?? namespace;
    const key = `../locales/${language}/${fileName}.json`;
    const loader = localeModules[key];
    if (!loader) {
      callback(new Error(`Missing locale file: ${key}`), null);
      return;
    }
    loader()
      .then((mod) => callback(null, mod.default))
      .catch((err) => callback(err, null));
  },
};

const isBrowser = typeof window !== "undefined";

function getInitialLanguage(): SupportedLanguage {
  if (!isBrowser) return "en";
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if ((SUPPORTED_LANGUAGES as readonly string[]).includes(stored ?? "")) {
      return stored as SupportedLanguage;
    }
  } catch {}
  const browserLang = navigator.language.toLowerCase();
  if (browserLang.startsWith("de")) return "de";
  if (browserLang.startsWith("fr")) return "fr";
  return "en";
}

export const initialLanguage = getInitialLanguage();
if (isBrowser) document.documentElement.lang = initialLanguage;

export const i18nReady = i18n
  .use(lazyJsonBackend)
  .use(initReactI18next)
  .init({
    lng: initialLanguage,
    fallbackLng: "en",
    ns: ["common"],
    defaultNS: "common",
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });

i18n.services.formatter?.add("compact", (value, lng) =>
  formatCompactNumber(Number(value), lng),
);

i18n.on("languageChanged", (lng) => {
  if (!isBrowser) return;
  document.documentElement.lang = lng;
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
  } catch {}
});

export function withNamespaces<T>(
  load: () => Promise<T>,
  namespaces: readonly string[],
): () => Promise<T> {
  return () =>
    Promise.all([load(), i18n.loadNamespaces([...namespaces])]).then(
      ([module]) => module,
    );
}

export default i18n;
