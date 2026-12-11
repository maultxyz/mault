import * as Linking from "expo-linking";
import { API_BASE } from "@/lib/constants/config";

export function absoluteUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^(https?:|data:|file:)/.test(url)) return url;
  return `${API_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
}

export function readQueryParam(url: string, name: string): string | null {
  const value = Linking.parse(url).queryParams?.[name];
  return typeof value === "string" && value ? value : null;
}
