import type { BusinessPermissions, BusinessStage } from "./business.interface";

export interface EmployeeTitle {
  guid: string;
  name: string;
  permissions: BusinessPermissions;
}

export interface EmployeeTitleSettings {
  titles: EmployeeTitle[];
  titleGuidByUserId: Record<string, string>;
}

export interface EmployeeTitleMember {
  userId: string;
  name: string;
  titleGuid: string | null;
}

export interface EmployeeTitlesResponse {
  titles: EmployeeTitle[];
  members: EmployeeTitleMember[];
  canEdit: boolean;
}

export interface EmployeeTitleInput {
  name: string;
  permissions: BusinessPermissions;
  memberUserIds: string[];
}

export interface GrantedPermissionCount {
  stage: BusinessStage;
  count: number;
  total: number;
}
