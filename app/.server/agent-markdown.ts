import { gql } from "@shopify/hydrogen";
import { getSelectedProductOptions } from "@weaverse/hydrogen/react-router";
import { PRODUCT_QUERY } from "~/graphql/queries";
import { CACHE_DEFAULT, CacheLong } from "~/utils/cache";
import { COMBINED_LISTINGS_CONFIGS } from "~/utils/combined-listings";
import { getLocaleSegment } from "~/utils/locale";
import {
  redirectIfCombinedListing,
  redirectIfHandleIsLocalized,
} from "~/utils/redirect";
import { unwrapStorefront } from "~/utils/storefront";
import type { createAppLoadContext } from "./context";

const CATALOG_QUERY =
  gql(`query agentCatalog($country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
  shop { name description }
  products(first: 8) { nodes { handle title } }
}`);

export function getAgentMarkdownPage(request: Request, pathname: string) {
  if (
    (request.method !== "GET" && request.method !== "HEAD") ||
    pathname.endsWith(".data")
  ) {
    return null;
  }
  const { searchParams } = new URL(request.url);
  let studioPreview = searchParams.has("isDesignMode");
  searchParams.forEach((_value, key) => {
    studioPreview ||= key.startsWith("weaverse");
  });
  if (studioPreview) {
    return null;
  }
  if (pathname === "/") {
    return { type: "home" } as const;
  }
  const handle = /^\/products\/([^/]+)\/?$/.exec(pathname)?.[1];
  if (!handle) {
    return null;
  }
  try {
    return { type: "product", handle: decodeURIComponent(handle) } as const;
  } catch {
    return null;
  }
}

export function prefersAgentMarkdown(accept: string | null) {
  const quality = new Map<string, number>();
  for (const range of accept?.split(",") ?? []) {
    const [type, ...params] = range
      .toLowerCase()
      .split(";")
      .map((part) => part.trim());
    const weight = params.find((param) => /^q\s*=/.test(param));
    const value = weight ? Number(weight.split("=")[1]) : 1;
    if (value >= 0 && value <= 1) {
      quality.set(type, Math.max(value, quality.get(type) ?? 0));
    }
  }
  const markdown = quality.get("text/markdown") ?? 0;
  const html =
    quality.get("text/html") ??
    quality.get("text/*") ??
    quality.get("*/*") ??
    0;
  return markdown > 0 && markdown >= html;
}

function markdownText(value: string | null | undefined) {
  return (value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\\`*_[\]<>#~|]/g, "\\$&");
}

export async function resolveAgentMarkdownResponse(
  request: Request,
  page: ReturnType<typeof getAgentMarkdownPage>,
  context: Pick<Awaited<ReturnType<typeof createAppLoadContext>>, "storefront">,
  shopifyResponse: Promise<Response> | null,
) {
  const ownedResponse = await shopifyResponse;
  if (ownedResponse) {
    return ownedResponse;
  }

  return page && prefersAgentMarkdown(request.headers.get("Accept"))
    ? serveAgentMarkdown(request, page, context)
    : null;
}

async function serveAgentMarkdown(
  request: Request,
  page: NonNullable<ReturnType<typeof getAgentMarkdownPage>>,
  {
    storefront,
  }: Pick<Awaited<ReturnType<typeof createAppLoadContext>>, "storefront">,
) {
  const url = new URL(request.url);
  const locale = getLocaleSegment(url.pathname);
  const localePath = locale ? `/${locale}` : "";
  let lines: string[];
  if (page.type === "home") {
    const { shop, products } = unwrapStorefront(
      await storefront.graphql(CATALOG_QUERY, { cache: CacheLong() }),
    );
    lines = [
      `# ${markdownText(shop.name)}`,
      markdownText(shop.description),
      `## [Catalog](${url.origin}${localePath}/products)`,
      ...products.nodes.map(
        ({ title, handle }) =>
          `- [${markdownText(title)}](${url.origin}${localePath}/products/${encodeURIComponent(handle)})`,
      ),
      `[Store guide for shopping agents](${url.origin}/agents.md)`,
    ];
  } else {
    const { product, shop } = unwrapStorefront(
      await storefront.graphql(PRODUCT_QUERY, {
        variables: {
          handle: page.handle,
          selectedOptions: getSelectedProductOptions(request),
        },
        cache: CACHE_DEFAULT,
      }),
    );
    if (!product) {
      return null;
    }
    redirectIfHandleIsLocalized(request, {
      handle: page.handle,
      data: product,
    });
    if (COMBINED_LISTINGS_CONFIGS.redirectToFirstVariant) {
      redirectIfCombinedListing(request, product);
    }
    const variant = product.selectedOrFirstAvailableVariant;
    lines = [
      `# ${markdownText(product.title)}`,
      markdownText(product.description),
      variant && `- Variant: ${markdownText(variant.title)}`,
      variant &&
        `- Price: ${variant.price.amount} ${variant.price.currencyCode}`,
      variant &&
        `- Availability: ${variant.availableForSale ? "In stock" : "Out of stock"}`,
      shop.refundPolicy?.body.trim() &&
        `[Refund policy](${url.origin}${localePath}/policies/${encodeURIComponent(shop.refundPolicy.handle)})`,
    ].filter(Boolean);
  }

  return new Response(
    request.method === "HEAD"
      ? null
      : `${lines.filter(Boolean).join("\n\n")}\n`,
    {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
