import { gql, type StorefrontApi } from "@shopify/hydrogen";
import type { AppLoadContext } from "react-router";
import type { ProductCardFragment } from "~/graphql/storefront-types";
import type { ThemivoItem } from "~/types/wishlist";
import { CacheShort } from "./cache";
import { SALE_PRODUCT_CARDS_QUERY } from "./sale-pagination.server";
import { unwrapStorefront } from "./storefront";
import { productGid, variantGid } from "./themivo-wishlist.server";

type ThemivoWishlistProductsQuery = StorefrontApi.ResultOf<
  typeof WISHLIST_PRODUCTS
>;

const MAX_NODES_PER_QUERY = 250;

export async function hydrateThemivoItems(
  storefront: AppLoadContext["storefront"],
  items: ThemivoItem[],
  hiddenPrices: string[],
  { savedForLater = false }: { savedForLater?: boolean } = {},
) {
  if (!items.length) {
    return [];
  }
  const ids = [
    ...new Set(
      items.flatMap((item) => [
        productGid(item.productId),
        ...(item.variantId ? [variantGid(item.variantId)] : []),
      ]),
    ),
  ];
  const nodes: ThemivoWishlistProductsQuery["nodes"] = [];
  for (let start = 0; start < ids.length; start += MAX_NODES_PER_QUERY) {
    const batch = unwrapStorefront(
      await storefront.graphql(WISHLIST_PRODUCTS, {
        variables: {
          ids: ids.slice(start, start + MAX_NODES_PER_QUERY),
        },
        cache: CacheShort(),
      }),
    );
    nodes.push(...batch.nodes);
  }
  const byId = new Map(
    nodes.flatMap((node) =>
      node && "id" in node ? [[node.id, node] as const] : [],
    ),
  );
  const hidden = new Set(hiddenPrices);
  return items.flatMap((item) => {
    const product = byId.get(productGid(item.productId));
    if (!product || !("handle" in product)) {
      return [];
    }
    const savedVariant = item.variantId
      ? byId.get(variantGid(item.variantId))
      : null;
    const variant = item.variantId
      ? savedVariant &&
        "availableForSale" in savedVariant &&
        savedVariant.product?.id === product.id
        ? savedVariant
        : null
      : product.selectedOrFirstAvailableVariant;
    return [
      {
        productId: product.id,
        variantId: item.variantId ? variantGid(item.variantId) : "",
        title: product.title,
        handle: product.handle,
        image:
          (savedVariant && "image" in savedVariant
            ? savedVariant.image
            : null) ?? product.featuredImage,
        selectedOptions:
          savedVariant && "selectedOptions" in savedVariant
            ? savedVariant.selectedOptions
            : undefined,
        swatches: product.options.flatMap(({ name, optionValues }) =>
          optionValues.flatMap(({ name: value, swatch }) =>
            swatch?.color || swatch?.image?.previewImage
              ? [
                  {
                    name,
                    value,
                    color: swatch.color,
                    image: swatch.image?.previewImage,
                    selected:
                      variant?.selectedOptions?.some(
                        (option) =>
                          option.name === name && option.value === value,
                      ) ?? false,
                  },
                ]
              : [],
          ),
        ),
        price: hidden.has(item.productId) ? null : (variant?.price ?? null),
        compareAtPrice: hidden.has(item.productId)
          ? null
          : (variant?.compareAtPrice ?? null),
        needsSellingPlanSelection: Boolean(
          variant?.availableForSale && product.requiresSellingPlan,
        ),
        merchandiseId:
          variant?.availableForSale && !product.requiresSellingPlan
            ? variant.id
            : null,
        inventory: variant
          ? {
              currentlyNotInStock: variant.currentlyNotInStock,
              quantityAvailable: variant.quantityAvailable,
              quantityRule: variant.quantityRule,
            }
          : null,
        quantity: savedForLater ? (item.quantity ?? 1) : 1,
      },
    ];
  });
}

export const WISHLIST_PRODUCTS = gql(`
  query ThemivoWishlistProducts($ids: [ID!]!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    nodes(ids: $ids) {
      ... on Product {
        id
        title
        handle
        requiresSellingPlan
        options { name optionValues { name swatch { color image { previewImage { url altText width height } } } } }
        featuredImage { url altText width height }
        selectedOrFirstAvailableVariant {
          id
          availableForSale
          currentlyNotInStock
          quantityAvailable
          quantityRule { minimum maximum increment }
          price { amount currencyCode }
          compareAtPrice { amount currencyCode }
          selectedOptions { name value }
        }
      }
      ... on ProductVariant {
        id
        availableForSale
        currentlyNotInStock
        quantityAvailable
        quantityRule { minimum maximum increment }
        price { amount currencyCode }
        compareAtPrice { amount currencyCode }
        product { id }
        image { url altText width height }
        selectedOptions { name value }
      }
    }
  }
`);

export async function themivoVariantBelongsToProduct(
  storefront: AppLoadContext["storefront"],
  variantId: string,
  productId: string,
) {
  const { node } = unwrapStorefront(
    await storefront.graphql(
      gql(`
    query ThemivoWishlistVariantProduct($id: ID!) {
      node(id: $id) {
        ... on ProductVariant { product { id } }
      }
    }
  `),
      { variables: { id: variantId }, cache: CacheShort() },
    ),
  );
  return Boolean(node && "product" in node && node.product.id === productId);
}

export async function readThemivoSuggestions(
  storefront: AppLoadContext["storefront"],
  collectionId: string,
  count: number,
  hiddenIds: string[],
) {
  const { collection } = unwrapStorefront(
    await storefront.graphql(
      gql(`
      query ThemivoWishlistSuggestions($id: ID!, $first: Int!, $country: CountryCode, $language: LanguageCode)
      @inContext(country: $country, language: $language) {
        collection(id: $id) {
          products(first: $first) {
            nodes {
              id
              availableForSale
            }
          }
        }
      }
    `),
      {
        variables: {
          id: collectionId,
          first: count * 2,
        },
        cache: CacheShort(),
      },
    ),
  );
  const hidden = new Set(hiddenIds.map(productGid));
  const ids = (collection?.products.nodes ?? [])
    .filter((product) => product.availableForSale && !hidden.has(product.id))
    .map(({ id }) => id);
  if (!ids.length) {
    return [];
  }

  const { nodes } = unwrapStorefront(
    await storefront.graphql(SALE_PRODUCT_CARDS_QUERY, {
      variables: { ids },
      cache: CacheShort(),
    }),
  );
  const products = new Map(
    nodes.flatMap((node) =>
      node && "id" in node ? [[node.id, node] as const] : [],
    ),
  );
  return ids
    .map((id) => products.get(id))
    .filter((product): product is ProductCardFragment =>
      Boolean(product?.images.nodes.length),
    )
    .slice(0, count);
}
