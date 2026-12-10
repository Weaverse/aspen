import { ShopifyScripts } from "@shopify/hydrogen/react";
import { type ComponentProps, Suspense } from "react";

export function StorefrontScripts(
  props: ComponentProps<typeof ShopifyScripts>,
) {
  // Keep CDN-injected head scripts outside this group's hydration boundary.
  return (
    <Suspense fallback={null}>
      <ShopifyScripts {...props} />
    </Suspense>
  );
}
