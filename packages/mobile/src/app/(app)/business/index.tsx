import { useQuery } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { PageLoading } from "@/components/ui/page-loading";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { BusinessHub } from "@/features/business/components/business-hub";
import { useActiveOrgId } from "@/hooks/use-org";
import { BUSINESS_TAB_PATHNAME } from "@/lib/constants/business";

export default function BusinessScreen() {
  const params = useLocalSearchParams<Record<string, string>>();
  const access = useQuery(businessAccessQueryOptions(useActiveOrgId()));
  if (access.isPending) return <PageLoading />;
  if (access.data && !access.data.isLocked) return <Redirect href={{ pathname: BUSINESS_TAB_PATHNAME, params }} />;
  return <BusinessHub onBack={() => router.back()} />;
}
