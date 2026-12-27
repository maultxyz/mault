import { useQuery } from "@tanstack/react-query";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { employeeTitlesQueryOptions } from "@/features/business/api/employee-titles";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useEmployeeTitles() {
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const access = useQuery(businessAccessQueryOptions(orgId));
  const hasBusinessTools = useHasBusinessTools();
  const isAvailable =
    billing.data?.featureFlags?.employeeTitles === true && hasBusinessTools && access.data?.canManageSettings === true;
  const query = useQuery({ ...employeeTitlesQueryOptions(orgId), enabled: isAvailable && !!orgId });
  const titles = query.data?.titles ?? [];
  const members = query.data?.members ?? [];

  return {
    isAvailable,
    query,
    titles,
    members,
    canEdit: query.data?.canEdit ?? false,
    titleNameOf: (userId: string): string | null => {
      const guid = members.find((member) => member.userId === userId)?.titleGuid;
      return titles.find((title) => title.guid === guid)?.name ?? null;
    },
  };
}
