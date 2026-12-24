import type { DesktopAppInfo } from "@magic-vault/shared";

export interface DesktopAppVersionState {
  isDesktopApp: boolean;
  isLoading: boolean;
  appInfo: DesktopAppInfo | null;
}
