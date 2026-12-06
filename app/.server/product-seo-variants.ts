import {
  PRODUCT_SEO_VARIANTS_QUERY,
  type ProductSeoVariantsQuery,
} from "~/graphql/queries";
import { CACHE_DEFAULT } from "~/utils/cache";
import { unwrapStorefront } from "~/utils/storefront";
import type { createRequestStorefront } from "./storefront";

type SeoVariants = NonNullable<
  ProductSeoVariantsQuery["product"]
>["variants"]["nodes"];

export async function loadProductSeoVariants(
  storefront: Pick<ReturnType<typeof createRequestStorefront>, "graphql">,
  handle: string,
): Promise<SeoVariants | undefined> {
  const variants = new Map<string, SeoVariants[number]>();
  const seenCursors = new Set<string>();
  let after: string | null = null;

  // Let the PDP use its existing variant data if the full connection fails.
  try {
    while (true) {
      const { product } = unwrapStorefront(
        await storefront.graphql(PRODUCT_SEO_VARIANTS_QUERY, {
          variables: { handle, after },
          cache: CACHE_DEFAULT,
        }),
      );
      if (!product) {
        return undefined;
      }
      for (const variant of product.variants.nodes) {
        variants.set(variant.id, variant);
      }
      const { hasNextPage, endCursor } = product.variants.pageInfo;
      if (!hasNextPage) {
        return Array.from(variants.values());
      }
      if (!endCursor || seenCursors.has(endCursor)) {
        return undefined;
      }
      seenCursors.add(endCursor);
      after = endCursor;
    }
  } catch {
    return undefined;
  }
}
