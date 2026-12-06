import assert from "node:assert/strict";
import test from "node:test";
import { type LoaderFunctionArgs, matchRoutes } from "react-router";
import { cartHandlers } from "../app/.server/cart";
import { AppSession } from "../app/.server/session";
import {
  createRequestStorefront,
  resolveRequestLocale,
} from "../app/.server/storefront";
import { getLegacyBrowseRedirect } from "../app/utils/collection-browse";
import { getPaginationVariables } from "../app/utils/pagination";
import type { ProductQuery } from "../app/graphql/storefront-types";
import routes from "../app/routes";
import * as customRoute from "../app/routes/($locale).$";
import { getSeoMeta } from "../app/utils/seo-meta";
import {
  localizedSeoMeta,
  withWeaverseSeo,
} from "../app/utils/seo-translation";
import { seoPayload } from "../app/utils/seo.server";
import { InMemoryCache } from "./helpers/cache";

const secret = "migration-test-session-secret-at-least-32-characters";
test("anonymous sessions do not emit cookies; market choices survive the signed cookie", async () => {
  const request = new Request("https://store.example/fr-fr/products/chair");
  const session = await AppSession.init(request, [secret]);
  assert.equal(await session.commit(), undefined);
  session.set("marketCountry", "ES");
  const headers = new Headers(await session.commit());
  const cookie = headers.get("Set-Cookie");
  assert.ok(cookie?.includes("Secure"));
  const restored = await AppSession.init(
    new Request(request, { headers: { Cookie: cookie.split(";")[0] } }),
    [secret],
  );
  assert.equal(restored.get("marketCountry"), "ES");
  assert.equal(await restored.commit(), undefined);
});

test("unprefixed handlers inherit only same-origin market paths and login return_to", () => {
  assert.equal(
    resolveRequestLocale(
      new Request("https://store.example/api/cart", {
        headers: { Referer: "https://store.example/fr-fr/products/chair" },
      }),
    ).language,
    "FR",
  );
  assert.equal(
    resolveRequestLocale(
      new Request("https://store.example/api/cart", {
        headers: { Referer: "https://foreign.example/fr-fr/products/chair" },
      }),
    ).language,
    "EN",
  );
  assert.equal(
    resolveRequestLocale(
      new Request(
        "https://store.example/account/login?return_to=/es-es/account",
      ),
    ).language,
    "ES",
  );
});

test("Hydrogen owns the cart JSON response with private caching and no anonymous cookie", async () => {
  const request = new Request("https://store.example/api/cart");
  const storefront = createRequestStorefront({
    request,
    env: { PUBLIC_STORE_DOMAIN: "store.example" } as Env,
    cache: new InMemoryCache(),
    waitUntil: () => undefined,
  });
  const result = await cartHandlers.get({
    request,
    storefrontClient: storefront,
  });
  assert.equal(result.type, "json");
  assert.equal(result.data.cart, null);
  assert.match(new Headers(result.headers).get("Cache-Control"), /no-store/);
  assert.equal(new Headers(result.headers).get("Set-Cookie"), null);
});

test("legacy filters and sort redirect without losing merchant query params", () => {
  const redirect = getLegacyBrowseRedirect(
    new URL(
      'https://store.example/fr-fr/collections/chairs?filter.productVendor="Aspen"&sort=price-low-high&cursor=old&direction=next&utm_source=email',
    ),
  );
  assert.ok(redirect);
  const url = new URL(redirect, "https://store.example");
  assert.equal(url.pathname, "/fr-fr/collections/chairs");
  assert.equal(url.searchParams.get("filter.p.vendor"), "Aspen");
  assert.equal(url.searchParams.get("sort_by"), "price-ascending");
  assert.equal(url.searchParams.get("utm_source"), "email");
  assert.equal(url.searchParams.has("cursor"), false);
});

test("cursor pagination keeps forward and backward navigation", () => {
  assert.deepEqual(
    getPaginationVariables(
      new Request("https://store.example/products?before=abc"),
      { pageBy: 16 },
    ),
    { last: 16, startCursor: "abc" },
  );
  assert.deepEqual(
    getPaginationVariables(
      new Request("https://store.example/products?after=abc"),
      { pageBy: 16 },
    ),
    { first: 16, endCursor: "abc" },
  );
});

test("ported SEO keeps title, canonical, description and JSON-LD output", () => {
  const meta = getSeoMeta({
    title: "Chair",
    description: "Aspen chair",
    url: "https://store.example/fr-fr/products/chair",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Product",
      name: "Chair",
    },
  });
  assert.ok(meta.some((item) => "title" in item && item.title === "Chair"));
  assert.ok(
    meta.some(
      (item) =>
        "name" in item &&
        item.name === "description" &&
        item.content === "Aspen chair",
    ),
  );
  assert.ok(
    meta.some(
      (item) =>
        "rel" in item &&
        item.rel === "canonical" &&
        item.href === "https://store.example/fr-fr/products/chair",
    ),
  );
  assert.ok(meta.some((item) => "script:ld+json" in item));
});

test("product cards use the featured image and inherit the merchant site name", () => {
  const url = "https://store.example/fr-fr/products/chair?variant=2";
  const product = {
    title: "Chair",
    featuredImage: { url: "/assets/featured.webp", width: 1200, height: 630 },
    selectedOrFirstAvailableVariant: {
      image: { url: "https://cdn.example/selected.png" },
      price: { amount: "129", currencyCode: "EUR" },
    },
  } as NonNullable<ProductQuery["product"]>;
  const root = { id: "root", data: { seo: { siteName: "Merchant" } } };
  const meta = localizedSeoMeta(
    [root],
    { url },
    seoPayload.product({ product, url }),
  );
  const image = "https://store.example/assets/featured.webp";
  for (const tag of [
    { property: "og:type", content: "product" },
    { property: "og:site_name", content: "Merchant" },
    { property: "og:image", content: image },
    { property: "og:image:type", content: "image/webp" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: image },
    { tagName: "link", rel: "canonical", href: url.split("?")[0] },
  ]) {
    assert.deepEqual(
      meta.filter((item) => JSON.stringify(item) === JSON.stringify(tag)),
      [tag],
    );
  }
});

test("social cards keep route type and skip unsupported image URLs", () => {
  const tags = getSeoMeta({
    title: "Journal",
    url: "https://store.example/blogs",
    ogType: "article",
    media: ["data:image/png,invalid", "//cdn.example/journal.png"],
  });
  assert.deepEqual(
    tags.filter((tag) => "property" in tag && tag.property === "og:image"),
    [{ property: "og:image", content: "https://cdn.example/journal.png" }],
  );
  assert.ok(
    tags.some(
      (tag) =>
        "property" in tag &&
        tag.property === "og:type" &&
        tag.content === "article",
    ),
  );
  const noImage = getSeoMeta({
    title: "Page",
    media: "data:image/png,invalid",
  });
  assert.ok(
    noImage.some(
      (tag) =>
        "name" in tag &&
        tag.name === "twitter:card" &&
        tag.content === "summary",
    ),
  );
  assert.ok(
    !noImage.some((tag) => "name" in tag && tag.name === "twitter:image"),
  );
});

test("Custom Page metadata prefers Studio and keeps the locale canonical", () => {
  const canonical = "https://store.example/fr-fr/custom";
  const image = "https://cdn.example/studio.png";
  const route = getSeoMeta({
    title: "Storefront",
    description: "Storefront description",
    siteName: "Merchant",
    url: canonical,
    media: { url: "https://cdn.example/default.webp", width: 1200 },
  });
  const merged = withWeaverseSeo(route, [
    { title: "Studio custom page" },
    { name: "description", content: "Studio description" },
    { property: "og:type", content: "article" },
    { property: "og:image", content: image },
    { name: "twitter:title", content: "Studio Twitter title" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: image },
    { tagName: "link", rel: "canonical", href: "https://store.example/custom" },
  ]);

  assert.deepEqual(
    merged.filter((tag) => "title" in tag),
    [{ title: "Studio custom page" }],
  );
  assert.deepEqual(
    merged.filter((tag) => "rel" in tag && tag.rel === "canonical"),
    [{ tagName: "link", rel: "canonical", href: canonical }],
  );
  for (const [key, content] of [
    ["description", "Studio description"],
    ["og:type", "article"],
    ["og:site_name", "Merchant"],
    ["og:image", image],
    ["twitter:title", "Studio Twitter title"],
    ["twitter:card", "summary_large_image"],
    ["twitter:image", image],
  ]) {
    const values = merged.flatMap((tag) =>
      ("name" in tag && tag.name === key) ||
      ("property" in tag && tag.property === key)
        ? [tag.content]
        : [],
    );
    assert.deepEqual(values, [content], key);
  }
  assert.ok(
    !merged.some(
      (tag) =>
        "property" in tag &&
        typeof tag.property === "string" &&
        tag.property.startsWith("og:image:"),
    ),
  );
  assert.deepEqual(withWeaverseSeo(route, []), route);
  const studioCanonical = {
    tagName: "link",
    rel: "canonical",
    href: canonical,
  };
  assert.deepEqual(withWeaverseSeo([], [studioCanonical]), [studioCanonical]);
});

for (const pathname of ["/fr-fr/custom", "/custom/nested"]) {
  test(`Custom route ${pathname} applies Studio SEO to the matched page`, async () => {
    const canonical = `https://store.example${pathname}`;
    const url = new URL(`${canonical}?utm_source=test`);
    const matches = matchRoutes(
      routes.map(({ file, path }) => ({ id: file, path })),
      url.pathname,
    );
    const match = matches?.at(-1);
    assert.equal(match?.route.id, "routes/($locale).$.tsx");
    assert.ok(match);

    const studioPage = {
      id: "custom-page",
      seo: {
        title: "Studio page title",
        description: "Studio page description",
        canonicalUrl: "https://store.example/default-page",
        openGraph: { title: "Studio Open Graph title" },
        twitter: { title: "Studio Twitter title" },
      },
    };
    const context = {
      weaverse: {
        async loadPage({ type }: { type: string }) {
          assert.equal(type, "CUSTOM");
          return { page: studioPage };
        },
      },
    } as LoaderFunctionArgs["context"];
    const data = await customRoute.loader({
      context,
      params: match.params,
      request: new Request(url),
      url,
      pattern: match.route.path ?? "",
    });
    const rootData = {
      seo: seoPayload.root({
        shop: {
          id: "gid://shopify/Shop/1",
          name: "Default shop",
          description: "Default shop description",
          primaryDomain: { url: url.origin },
          brand: null,
        },
        url: url.href,
      }),
    };
    const metaArgs = {
      data,
      loaderData: data,
      location: {
        pathname: url.pathname,
        search: url.search,
        hash: "",
        state: null,
        key: "default",
      },
      params: match.params,
      matches: [
        {
          id: "root",
          pathname: "/",
          params: match.params,
          data: rootData,
          loaderData: rootData,
          meta: [],
        },
      ],
    };
    const tags = customRoute.meta(metaArgs);

    assert.deepEqual(
      tags.filter((tag) => "title" in tag),
      [{ title: "Studio page title" }],
    );
    assert.deepEqual(
      tags.filter((tag) => "rel" in tag && tag.rel === "canonical"),
      [{ tagName: "link", rel: "canonical", href: canonical }],
    );
    for (const [key, content] of [
      ["description", "Studio page description"],
      ["og:title", "Studio Open Graph title"],
      ["twitter:title", "Studio Twitter title"],
    ]) {
      assert.deepEqual(
        tags.flatMap((tag) =>
          ("name" in tag && tag.name === key) ||
          ("property" in tag && tag.property === key)
            ? [tag.content]
            : [],
        ),
        [content],
        key,
      );
    }
  });
}

test("Shopify redirects preserve market prefixes during single-fetch navigation", async () => {
  const { marketAwareRedirect } =
    await import("../app/.server/market-redirect");
  let lookedUp = "";
  const result = await marketAwareRedirect(
    new Request("https://store.example/fr-fr/old.data"),
    async (request) => {
      lookedUp = new URL(request.url).pathname;
      return new Response(null, {
        status: 301,
        headers: { Location: "/products/chair?ref=old" },
      });
    },
  );
  assert.equal(lookedUp, "/old");
  assert.equal(result.status, 204);
  assert.equal(
    result.headers.get("X-Remix-Redirect"),
    "/fr-fr/products/chair?ref=old",
  );
  assert.equal(result.headers.get("Location"), null);
});

test("queued cart removal reaches Hydrogen's JSON handler as zero-quantity lines", async () => {
  const { createAspenCart } = await import("../app/.server/cart-gateway");
  const request = new Request("https://store.example/cart", {
    headers: { Cookie: "cart=test-cart?key=test-key" },
  });
  const storefront = createRequestStorefront({
    request,
    env: { PUBLIC_STORE_DOMAIN: "store.example" } as Env,
    cache: new InMemoryCache(),
    waitUntil: () => undefined,
  });
  const operations: Array<Record<string, unknown>> = [];
  const removedCart = { id: "gid://shopify/Cart/test-cart", totalQuantity: 0 };
  Object.defineProperty(storefront, "graphql", {
    value: async (
      _document: unknown,
      options: { variables: Record<string, unknown> },
    ) => {
      operations.push(options.variables);
      return {
        data:
          operations.length === 1
            ? { cartBuyerIdentityUpdate: { cart: null, userErrors: [] } }
            : {
                cartLinesRemove: {
                  cart: removedCart,
                  userErrors: [],
                  warnings: [],
                },
              },
        headers: new Headers(),
      };
    },
  });
  const gateway = createAspenCart({
    request,
    storefront,
    getCustomerAccessToken: async () => null,
  });
  const result = await gateway.removeLines(["gid://shopify/CartLine/line-1"]);
  assert.deepEqual(result.userErrors, []);
  assert.deepEqual(result.cart, removedCart);
  assert.equal(operations.length, 2);
  assert.deepEqual(operations[1].lineIds, ["gid://shopify/CartLine/line-1"]);
});
