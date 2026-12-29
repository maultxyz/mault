import {
  REQUEST_METHODS_WITHOUT_CHANGES,
  VIEW_ONLY_IMPERSONATION_POST_PATHS,
} from "./constants/auth";

export function isRequestAllowedWhileViewOnly(method: string, path: string): boolean {
  if (REQUEST_METHODS_WITHOUT_CHANGES.includes(method)) return true;
  return method === "POST" && VIEW_ONLY_IMPERSONATION_POST_PATHS.some((pattern) => pattern.test(path));
}
