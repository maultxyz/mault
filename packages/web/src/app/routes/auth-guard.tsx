import AuthGuardLocal from "./local/auth-guard";
import AuthGuardNeon from "./neon/auth-guard";
import { useIsLinkedPiLocalSession } from "@/hooks/use-linked-pi-local-session";
import { AUTH_PROVIDER } from "@/lib/constants/auth";
import { Outlet } from "react-router-dom";

const AuthGuardForAuthProvider =
  AUTH_PROVIDER === "local" ? AuthGuardLocal : AuthGuardNeon;

export default function AuthGuard() {
  const isLinkedPiLocalSession = useIsLinkedPiLocalSession();
  if (isLinkedPiLocalSession) return <Outlet />;
  return <AuthGuardForAuthProvider />;
}
