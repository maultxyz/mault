import { effectiveBusinessPermissions, toBusinessPermissions } from "./business";
import { BUSINESS_PERMISSION_GROUPS } from "./constants/business.constant";
import type { BusinessPermissions } from "./interfaces/business.interface";
import type {
  EmployeeTitle,
  EmployeeTitleInput,
  EmployeeTitleSettings,
  GrantedPermissionCount,
} from "./interfaces/employee-title.interface";

export function toEmployeeTitleSettings(value: unknown): EmployeeTitleSettings {
  const stored = value && typeof value === "object" ? (value as Partial<EmployeeTitleSettings>) : {};
  const titles = (Array.isArray(stored.titles) ? stored.titles : []).map((title) => ({
    guid: title.guid,
    name: title.name,
    permissions: toBusinessPermissions(title.permissions),
  }));
  return { titles, titleGuidByUserId: { ...stored.titleGuidByUserId } };
}

export function employeeTitleOf(settings: EmployeeTitleSettings, userId: string): EmployeeTitle | null {
  const guid = settings.titleGuidByUserId[userId];
  return settings.titles.find((title) => title.guid === guid) ?? null;
}

export function employeeTitleNameTaken(
  titles: readonly EmployeeTitle[],
  name: string,
  exceptGuid: string | null,
): boolean {
  const wanted = name.trim().toLowerCase();
  return titles.some((title) => title.guid !== exceptGuid && title.name.toLowerCase() === wanted);
}

export function withEmployeeTitleSaved(
  settings: EmployeeTitleSettings,
  guid: string,
  input: EmployeeTitleInput,
  assignableUserIds: ReadonlySet<string>,
): EmployeeTitleSettings {
  const title: EmployeeTitle = { guid, name: input.name, permissions: input.permissions };
  const isNew = !settings.titles.some((stored) => stored.guid === guid);
  const kept = Object.entries(settings.titleGuidByUserId).filter(
    ([userId, titleGuid]) => titleGuid !== guid && assignableUserIds.has(userId),
  );
  const assigned = input.memberUserIds.filter((userId) => assignableUserIds.has(userId));
  return {
    titles: isNew
      ? [...settings.titles, title]
      : settings.titles.map((stored) => (stored.guid === guid ? title : stored)),
    titleGuidByUserId: {
      ...Object.fromEntries(kept),
      ...Object.fromEntries(assigned.map((userId) => [userId, guid])),
    },
  };
}

export function withoutEmployeeTitle(settings: EmployeeTitleSettings, guid: string): EmployeeTitleSettings {
  return {
    titles: settings.titles.filter((title) => title.guid !== guid),
    titleGuidByUserId: Object.fromEntries(
      Object.entries(settings.titleGuidByUserId).filter(([, titleGuid]) => titleGuid !== guid),
    ),
  };
}

export function grantedPermissionCounts(permissions: BusinessPermissions): GrantedPermissionCount[] {
  const effective = effectiveBusinessPermissions(permissions);
  return BUSINESS_PERMISSION_GROUPS.map((group) => ({
    stage: group.stage,
    count: group.permissions.filter((key) => effective[key]).length,
    total: group.permissions.length,
  })).filter(({ count }) => count > 0);
}
