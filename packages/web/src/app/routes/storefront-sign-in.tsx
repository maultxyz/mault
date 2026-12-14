import { StorefrontSignInPage } from "@/features/storefront-sign-in/components/storefront-sign-in-page";
import { publicQueryClient } from "@/lib/query-client";
import { QueryClientProvider } from "@tanstack/react-query";

export default function StorefrontSignInRoute() {
  return (
    <QueryClientProvider client={publicQueryClient}>
      <StorefrontSignInPage />
    </QueryClientProvider>
  );
}
