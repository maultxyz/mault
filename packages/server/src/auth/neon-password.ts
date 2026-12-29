import { NEON_AUTH_INVALID_CREDENTIALS_ERROR_CODE } from "@magic-vault/shared";
import { NEON_PASSWORD_CHECK_TIMEOUT_MS } from "../lib/constants/auth";
import { getWebUrl } from "../lib/constants/urls";
import type { PasswordCheck } from "../lib/interfaces/auth";

function postToNeonAuth(path: string, body: unknown, cookie?: string): Promise<Response> {
  return fetch(`${process.env.NEON_AUTH_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: new URL(getWebUrl()).origin,
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(NEON_PASSWORD_CHECK_TIMEOUT_MS),
  });
}

async function endPasswordCheckSession(signIn: Response): Promise<void> {
  const cookie = signIn.headers
    .getSetCookie()
    .map((setCookie) => setCookie.split(";")[0])
    .join("; ");
  if (!cookie) return;
  const signOut = await postToNeonAuth("/sign-out", {}, cookie);
  if (!signOut.ok) throw new Error(`Neon Auth answered ${signOut.status}`);
}

export async function isCurrentNeonPassword({ userId, email, password }: PasswordCheck): Promise<boolean> {
  const signIn = await postToNeonAuth("/sign-in/email", { email, password });
  const answer = (await signIn.json().catch(() => null)) as {
    code?: string;
    user?: { id?: string };
  } | null;
  if (!signIn.ok) {
    if (answer?.code === NEON_AUTH_INVALID_CREDENTIALS_ERROR_CODE) return false;
    throw new Error(`Checking the password with Neon Auth failed (${signIn.status})`);
  }
  await endPasswordCheckSession(signIn).catch((error) =>
    console.error("Ending the password check session failed", error),
  );
  return answer?.user?.id === userId;
}
