function jwtPayload(token: string): Record<string, unknown> | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function jwtExpiresAt(token: string): number | null {
  const exp = jwtPayload(token)?.exp;
  return typeof exp === "number" ? exp * 1000 : null;
}

export function jwtIssuer(token: string): string | null {
  const issuer = jwtPayload(token)?.iss;
  return typeof issuer === "string" ? issuer : null;
}
