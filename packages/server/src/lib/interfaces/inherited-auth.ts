import type { OrgRole } from "@magic-vault/shared";
import type { INHERITED_AUTH } from "../constants/inherited-auth";

export interface InheritedAuth {
  jwtClaims: string;
  userId: string;
  userRole: string;
  orgId: string;
  orgRole: OrgRole;
  impersonatedBy: string | null;
}

export interface InheritedAuthBindings {
  [INHERITED_AUTH]?: InheritedAuth;
}
