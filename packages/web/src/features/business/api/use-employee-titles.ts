import { useBusinessAccess } from "@/features/business/api/use-business";
import { employeeTitlesQueryOptions } from "@/features/business/api/business";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useQuery } from "@tanstack/react-query";

export function useEmployeeTitles() {
  const isFlagOn = useFeatureFlag("employeeTitles");
  const hasBusinessTools = useHasBusinessTools();
  const { orgId, access } = useBusinessAccess();
  const isAvailable = isFlagOn && hasBusinessTools && access?.canManageSettings === true;
  const query = useQuery({ ...employeeTitlesQueryOptions(orgId), enabled: isAvailable && !!orgId });
  const titles = query.data?.titles ?? [];
  const members = query.data?.members ?? [];

  return {
    isAvailable,
    isLoading: query.isLoading,
    isError: query.isError,
    titles,
    members,
    canEdit: query.data?.canEdit ?? false,
    titleNameOf: (userId: string): string | null => {
      const guid = members.find((member) => member.userId === userId)?.titleGuid;
      return titles.find((title) => title.guid === guid)?.name ?? null;
    },
  };
}
