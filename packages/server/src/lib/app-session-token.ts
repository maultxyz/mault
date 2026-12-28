export function neonSessionTokenOf(sessionCookieValue: string): string {
  return sessionCookieValue.split(".")[0] ?? "";
}
