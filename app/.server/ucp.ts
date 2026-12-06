import {
  createShopifyRequestContext,
  createStorefrontClient,
  defineShopifyI18n,
  handleShopifyRoutes,
} from "@shopify/hydrogen";
import { DEFAULT_LOCALE } from "~/utils/const";

const discoveryI18n = defineShopifyI18n({ defaultLocale: DEFAULT_LOCALE });
const oxygenOriginPattern = /^https:\/\/[a-z0-9-]+\.o2\.myshopify\.dev\/?$/i;

export function handleUcpDiscovery(request: Request, oxygenOrigin?: string) {
  const origin = oxygenOrigin?.trim();
  if (
    !origin ||
    (request.method !== "GET" && request.method !== "HEAD") ||
    new URL(request.url).pathname !== "/.well-known/ucp"
  ) {
    return null;
  }
  if (!oxygenOriginPattern.test(origin)) {
    console.error("UCP_PROFILE_OXYGEN_ORIGIN must be an HTTPS Oxygen origin");
    return Promise.resolve(
      new Response(
        request.method === "HEAD"
          ? null
          : JSON.stringify({ error: "UCP profile origin is misconfigured" }),
        {
          status: 500,
          headers: {
            "content-type": "application/json",
            "cache-control": "no-store",
          },
        },
      ),
    );
  }

  // Shopify serves discovery at the Oxygen edge. Use a separate tokenless
  // client so the override is limited to discovery on the same Shopify shop.
  const requestContext = createShopifyRequestContext({
    request,
    i18n: discoveryI18n,
  });
  const storefrontClient = createStorefrontClient({
    type: "public",
    requestContext,
    config: { storeDomain: origin },
  });

  return handleShopifyRoutes({ request, requestContext, storefrontClient });
}
