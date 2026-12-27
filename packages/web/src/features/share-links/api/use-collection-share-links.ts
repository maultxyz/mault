import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { collectionShareLinksQueryOptions } from "@/features/share-links/api/share-links";
import type { OrgShareLink } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";

export function useCollectionShareLinks(collectionGuid: string): OrgShareLink[] {
  const { activeOrg } = useOrg();
  const isEnabled = useFeatureFlag("collectionShareLinksMenu");
  const { data } = useQuery({
    ...collectionShareLinksQueryOptions(activeOrg?.id),
    enabled: isEnabled && !!activeOrg?.id,
  });
  return isEnabled ? (data ?? []).filter((link) => link.subjectGuid === collectionGuid) : [];
}
