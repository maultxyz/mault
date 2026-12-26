import { getSessionToken } from "@/lib/auth/session";

export function requireSessionToken(): string {
  const token = getSessionToken();
  if (!token) throw new Error("Not signed in.");
  return token;
}
