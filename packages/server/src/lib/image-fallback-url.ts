import { IMAGE_FALLBACK_HOSTS } from "./constants/urls";

export function fallbackImageUrl(url: string): string | null {
  const parsed = new URL(url);
  const fallbackHost = IMAGE_FALLBACK_HOSTS[parsed.hostname];
  if (!fallbackHost) return null;
  parsed.hostname = fallbackHost;
  return parsed.toString();
}
