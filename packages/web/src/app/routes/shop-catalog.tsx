import { ShopCatalogPageContent } from "@/features/business/components/shop-catalog-page-content";
import { publicQueryClient } from "@/lib/query-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

export default function ShopCatalogPage() {
  const { catalogGuid = "" } = useParams<{ catalogGuid: string }>();
  return (
    <QueryClientProvider client={publicQueryClient}>
      <ShopCatalogPageContent catalogGuid={catalogGuid} />
    </QueryClientProvider>
  );
}
