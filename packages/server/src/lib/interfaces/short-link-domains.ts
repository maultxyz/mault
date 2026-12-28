import type { ShortLinkDomainUse } from "@magic-vault/shared";

export interface ShortLinkDomainRequest {
  use: ShortLinkDomainUse;
  chosenBaseUrl: string | null;
}
