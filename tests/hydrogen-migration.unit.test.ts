import assert from "node:assert/strict";
import test from "node:test";
import { handleShopifyRoutes } from "@shopify/hydrogen";
import { type LoaderFunctionArgs, matchRoutes } from "react-router";
import { cartHandlers } from "../app/.server/cart";
import { loadProductSeoVariants } from "../app/.server/product-seo-variants";
import {
  getAgentMarkdownPage,
  prefersAgentMarkdown,
  resolveAgentMarkdownResponse,
} from "../app/.server/agent-markdown";
import { AppSession } from "../app/.server/session";
import {
  createRequestStorefront,
  resolveRequestLocale,
} from "../app/.server/storefront";
import { getLegacyBrowseRedirect } from "../app/utils/collection-browse";
import { getPaginationVariables } from "../app/utils/pagination";
import { routeTemplates } from "../app/utils/route-templates";
import type { ProductQuery } from "../app/graphql/storefront-types";
import { meta as rootMeta } from "../app/root";
import routes from "../app/routes";
import * as customRoute from "../app/routes/($locale).$";
import {
  loader as allProductsLoader,
  meta as allProductsMeta,
} from "../app/routes/($locale).products._index";
import { getSeoMeta } from "../app/utils/seo-meta";
import {
  localizedSeoMeta,
  localizedSeoMetaFromMatches,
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
    adjacentVariants: [],
    selectedOrFirstAvailableVariant: {
      image: { url: "https://cdn.example/selected.png" },
      price: { amount: "129", currencyCode: "EUR" },
      selectedOptions: [],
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
    { title: "Chair" },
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

test("agent Markdown is opt-in for public homepage and product document requests", () => {
  const product = "https://store.example/fr-fr/products/chair";
  assert.deepEqual(
    getAgentMarkdownPage(new Request(product), "/products/chair"),
    { type: "product", handle: "chair" },
  );
  assert.equal(
    getAgentMarkdownPage(
      new Request(product + "?isDesignMode=true"),
      "/products/chair",
    ),
    null,
  );
  assert.equal(
    getAgentMarkdownPage(
      new Request(product, { method: "POST" }),
      "/products/chair",
    ),
    null,
  );
  assert.equal(
    getAgentMarkdownPage(
      new Request(product + ".data"),
      "/products/chair.data",
    ),
    null,
  );
  assert.equal(prefersAgentMarkdown("text/markdown"), true);
  assert.equal(prefersAgentMarkdown("text/markdown;q=0, */*"), false);
  assert.equal(prefersAgentMarkdown("text/html,text/markdown;q=0.5"), false);
  assert.equal(prefersAgentMarkdown("text/*,text/markdown;q=0.5"), false);
});

test("Markdown waits for Hydrogen to redirect a variant ID before rendering the selected offer", async (t) => {
  const pathname = "/fr-fr/products/chair";
  const request = new Request(
    `https://store.example${pathname}?variant=2&ref=campaign`,
    {
      headers: { Accept: "text/markdown" },
    },
  );
  const makeStorefront = (incomingRequest: Request) =>
    createRequestStorefront({
      request: incomingRequest,
      env: { PUBLIC_STORE_DOMAIN: "store.example" } as Env,
      cache: new InMemoryCache(),
      waitUntil: () => undefined,
    });
  const storefront = makeStorefront(request);
  const lookup = t.mock.method(
    storefront,
    "graphql",
    async (_query: unknown, { variables }: { variables: { id: string } }) => {
      assert.equal(variables.id, "gid://shopify/ProductVariant/2");
      return {
        data: {
          node: {
            selectedOptions: [{ name: "Couleur", value: "Moss" }],
            product: { handle: "chair" },
          },
        },
      };
    },
  );
  const dispatch = (
    incomingRequest: Request,
    client: ReturnType<typeof makeStorefront>,
  ) =>
    resolveAgentMarkdownResponse(
      incomingRequest,
      getAgentMarkdownPage(incomingRequest, "/products/chair"),
      { storefront: client },
      handleShopifyRoutes({
        request: incomingRequest,
        storefrontClient: client,
        requestContext: client.requestContext,
        routeTemplates,
      }),
    );
  const redirect = await dispatch(request, storefront);
  assert.equal(redirect?.status, 302);
  assert.equal(lookup.mock.callCount(), 1);
  const location = new URL(redirect.headers.get("location"));
  assert.equal(location.pathname, pathname);
  assert.equal(location.searchParams.get("variant"), null);
  assert.equal(location.searchParams.get("Couleur"), "Moss");
  assert.equal(location.searchParams.get("ref"), "campaign");

  const nextRequest = new Request(location, { headers: request.headers });
  const nextStorefront = makeStorefront(nextRequest);
  t.mock.method(
    nextStorefront,
    "graphql",
    async (
      _query: unknown,
      {
        variables,
      }: { variables: { selectedOptions: { name: string; value: string }[] } },
    ) => {
      assert.ok(
        variables.selectedOptions.some(
          ({ name, value }) => name === "Couleur" && value === "Moss",
        ),
      );
      return {
        data: {
          shop: { refundPolicy: null },
          product: {
            handle: "chair",
            title: "Chair",
            selectedOrFirstAvailableVariant: {
              title: "Moss",
              price: { amount: "249.00", currencyCode: "EUR" },
              availableForSale: false,
            },
          },
        },
      };
    },
  );
  const markdown = await dispatch(nextRequest, nextStorefront);
  assert.equal(markdown?.status, 200);
  assert.match(markdown.headers.get("content-type"), /^text\/markdown/);
  const body = await markdown.text();
  assert.match(body, /^- Variant: Moss$/m);
  assert.match(body, /^- Price: 249\.00 EUR$/m);
  assert.match(body, /^- Availability: Out of stock$/m);
});

test("root meta handles missing loader data on a 404", () => {
  const pathname = "/zz-zz";
  const params = { locale: "zz-zz" };
  const metaArgs = {
    data: undefined,
    loaderData: undefined,
    error: new Response(null, { status: 404 }),
    location: { pathname, search: "", hash: "", key: "default", state: null },
    params,
    matches: [
      {
        id: "root",
        pathname: "/",
        params,
        data: undefined,
        loaderData: undefined,
        meta: [],
      },
    ],
  };

  assert.deepEqual(rootMeta(metaArgs), []);

  assert.deepEqual(localizedSeoMeta([], null, undefined), []);
});

test("All Products translates its title for the tab and social metadata", async () => {
  const pathname = "/products";
  const products = {
    nodes: [],
    pageInfo: { hasNextPage: false, hasPreviousPage: false },
  };
  const request = new Request(`https://store.example${pathname}`);
  const { seo } = await allProductsLoader({
    request,
    url: new URL(request.url),
    pattern: pathname,
    params: {},
    context: {
      storefront: { graphql: async () => ({ data: { products } }) },
      weaverse: { loadPage: async () => ({}) },
    } as unknown as Parameters<typeof allProductsLoader>[0]["context"],
  });

  const cases = [
    { merchantOverrides: undefined, title: "All Products | Collection" },
    {
      merchantOverrides: {
        seo: {
          allProducts: "Tous nos produits",
          collectionTemplate: "%s | Catalogue",
        },
      },
      title: "Tous nos produits | Catalogue",
    },
  ];

  for (const { merchantOverrides, title } of cases) {
    const rootData = { weaverseTheme: { merchantOverrides } };
    const routeData = { seo };
    const metaArgs = {
      data: routeData,
      loaderData: routeData,
      location: { pathname, search: "", hash: "", key: "default", state: null },
      params: {},
      matches: [
        {
          id: "root",
          pathname: "/",
          params: {},
          data: rootData,
          loaderData: rootData,
          meta: [],
        },
      ],
    };
    const metadata = allProductsMeta(
      metaArgs as unknown as Parameters<typeof allProductsMeta>[0],
    );

    assert.deepEqual(
      metadata.filter(
        (tag) =>
          "title" in tag ||
          ("property" in tag &&
            (tag.property === "og:title" || tag.property === "twitter:title")),
      ),
      [
        { title },
        { property: "og:title", content: title },
        { property: "twitter:title", content: title },
      ],
    );
  }
});

test("Collection and Blog keep literal Shopify SEO titles and fallback names", () => {
  const url = "https://store.example/";
  const root = {
    id: "root",
    data: { seo: { title: "Merchant", siteName: "Merchant" } },
  };
  const cases = [
    { seoTitle: "Shopify SEO title" },
    { seoTitle: null },
    { seoTitle: undefined },
    { seoTitle: "" },
    { seoTitle: " \n\t" },
    { fallbackName: "seo.home" },
    { fallbackName: "Furniture $& lighting" },
    { seoTitle: "seo.home" },
    { seoTitle: "Furniture $& lighting" },
  ];
  for (const { seoTitle, fallbackName } of cases) {
    const collectionTitle = fallbackName ?? "Beds";
    const blogTitle = fallbackName ?? "Journal";
    const collection = {
      title: collectionTitle,
      handle: "beds",
      seo: { title: seoTitle },
      products: { nodes: [] },
    } as Parameters<typeof seoPayload.collection>[0]["collection"];
    const blog = { title: blogTitle, seo: { title: seoTitle } };
    const collectionSeo = seoPayload.collection({ collection, url });
    const blogSeo = seoPayload.blog({ blog, url });
    const customTitle = seoTitle?.trim() ? seoTitle : undefined;

    for (const { tags, title } of [
      {
        tags: localizedSeoMetaFromMatches([
          root,
          { id: "collection", data: { seo: collectionSeo } },
        ]),
        title: `${customTitle ?? collectionTitle} | Collection`,
      },
      {
        tags: localizedSeoMeta([root], blogSeo),
        title: `${customTitle ?? blogTitle} | Blog`,
      },
    ]) {
      assert.deepEqual(
        tags.filter(
          (tag) =>
            "title" in tag ||
            ("property" in tag &&
              (tag.property === "og:title" ||
                tag.property === "twitter:title")),
        ),
        [
          { title },
          { property: "og:title", content: title },
          { property: "twitter:title", content: title },
        ],
        `Shopify SEO title ${JSON.stringify(seoTitle)} should render as ${title}`,
      );
    }
  }
});

test("Article and Page keep their own title fallback and Shopify SEO title precedence", () => {
  const url = "https://store.example/";
  for (const seoTitle of ["Shopify SEO title", null]) {
    const article = {
      title: "Design notes",
      seo: { title: seoTitle },
    } as Parameters<typeof seoPayload.article>[0]["article"];
    const page = { title: "About", seo: { title: seoTitle } };

    assert.deepEqual(
      localizedSeoMeta([], seoPayload.article({ article, url })).find(
        (tag) => "title" in tag,
      ),
      { title: `${seoTitle ?? article.title} | Journal` },
    );
    assert.deepEqual(
      localizedSeoMeta([], seoPayload.page({ page, url })).find(
        (tag) => "title" in tag,
      ),
      { title: `${seoTitle ?? page.title} | Page` },
    );
  }
});

test("homepage SEO uses the store description and preserves the title", () => {
  const url = "https://store.example/";
  const longDescription = "A".repeat(160);
  const cases = [
    {
      description: "Furniture & objets pour la maison",
      expected: "Furniture & objets pour la maison",
    },
    { description: longDescription, expected: `${"A".repeat(152)}...` },
    { description: "", expected: null },
    { description: null, expected: null },
    { description: " \n\t", expected: null },
    {
      description: "seo.home",
      expected: "seo.home",
      translatedTitle: "Accueil",
    },
  ];

  for (const { description, expected, translatedTitle } of cases) {
    const shop = {
      id: "gid://shopify/Shop/1",
      name: "Merchant",
      description,
      primaryDomain: { url: new URL(url).origin },
      brand: null,
    };
    const rootMatch = {
      id: "root",
      data: {
        seo: seoPayload.root({ shop, url }),
        weaverseTheme: translatedTitle
          ? { merchantOverrides: { seo: { home: translatedTitle } } }
          : undefined,
      },
    };
    const tags = localizedSeoMetaFromMatches([
      rootMatch,
      { id: "homepage", data: { seo: seoPayload.home({ shop }) } },
    ]);

    assert.deepEqual(
      tags.filter((tag) => "title" in tag),
      [{ title: `${translatedTitle ?? "Home"} | Merchant` }],
    );
    const expectedDescriptions =
      expected === null
        ? []
        : [
            { name: "description", content: expected },
            { property: "og:description", content: expected },
            { property: "twitter:description", content: expected },
          ];
    for (const meta of [tags, localizedSeoMetaFromMatches([rootMatch])]) {
      assert.deepEqual(
        meta.filter(
          (tag) =>
            ("name" in tag && tag.name === "description") ||
            ("property" in tag &&
              (tag.property === "og:description" ||
                tag.property === "twitter:description")),
        ),
        expectedDescriptions,
      );
    }
  }
});

test("organization publishes only the localized store-wide refund policy link", () => {
  const shop = {
    id: "gid://shopify/Shop/1",
    name: "Merchant",
    description: "Store description",
    primaryDomain: { url: "https://store.example" },
    brand: null,
  };
  const url = "https://store.example/fr-fr/products/chair?ref=campaign";
  const withPolicy = seoPayload.root({
    shop,
    refundPolicyHandle: "refund-policy",
    url,
  });
  const withoutPolicy = seoPayload.root({ shop, url });
  const organization = withPolicy.jsonLd;
  assert.ok(
    organization &&
      "@type" in organization &&
      organization["@type"] === "Organization",
  );
  assert.deepEqual(organization.hasMerchantReturnPolicy, {
    "@type": "MerchantReturnPolicy",
    merchantReturnLink: "https://store.example/fr-fr/policies/refund-policy",
  });
  const organizationWithoutPolicy = withoutPolicy.jsonLd;
  assert.ok(
    organizationWithoutPolicy &&
      "@type" in organizationWithoutPolicy &&
      organizationWithoutPolicy["@type"] === "Organization",
  );
  assert.equal(organizationWithoutPolicy.hasMerchantReturnPolicy, undefined);
});

test("product structured data emits Schema.org option properties and keeps custom options", () => {
  const makeVariant = (id: string, color: string) => ({
    id,
    title: color,
    selectedOptions: [
      { name: "Couleur", value: color },
      { name: "Taille", value: "Standard" },
      { name: "Frame finish", value: "Matte" },
    ],
    availableForSale: color === "Amber",
    price: { amount: "249.00", currencyCode: "EUR" as const },
    image: null,
    sku: color === "Amber" ? "CHAIR-AMBER" : null,
    barcode: color === "Amber" ? "4006381333931" : null,
  });
  const data = seoPayload.product({
    product: {
      id: "gid://shopify/Product/1",
      title: "Chair",
      description: "A chair",
      featuredImage: { url: "https://cdn.example/chair.jpg" },
      adjacentVariants: [],
    } as NonNullable<ProductQuery["product"]>,
    seoVariants: [makeVariant("1", "Amber"), makeVariant("2", "Moss")],
    url: "https://store.example/fr-fr/products/chair?Color=Moss&utm_source=email",
  });
  const schema = JSON.parse(JSON.stringify(data.jsonLd))[1];
  assert.equal(schema["@type"], "ProductGroup");
  assert.equal(schema.productGroupID, "gid://shopify/Product/1");
  assert.deepEqual(schema.variesBy, ["https://schema.org/color"]);
  assert.equal(schema.hasVariant[0].color, "Amber");
  assert.equal(schema.hasVariant[1].size, "Standard");
  assert.deepEqual(schema.hasVariant[1].additionalProperty, [
    { "@type": "PropertyValue", name: "Frame finish", value: "Matte" },
  ]);
  assert.equal(schema.hasVariant[0].gtin, "4006381333931");
  assert.equal(schema.hasVariant[0].sku, "CHAIR-AMBER");
  assert.equal(schema.hasVariant[1].sku, undefined);
  assert.equal(schema.hasVariant[1].gtin, undefined);
  assert.equal(
    schema.hasVariant[0].offers.availability,
    "https://schema.org/InStock",
  );
  assert.equal(
    schema.hasVariant[1].offers.availability,
    "https://schema.org/OutOfStock",
  );
  assert.equal(schema.hasVariant[1].offers.priceCurrency, "EUR");
  assert.equal(
    schema.hasVariant[1].offers.url,
    "https://store.example/fr-fr/products/chair?Couleur=Moss&Taille=Standard&Frame+finish=Matte",
  );
  assert.ok(
    schema.hasVariant.every(
      ({ offers }) => !Object.hasOwn(offers, "hasMerchantReturnPolicy"),
    ),
  );
});

test("product SEO variants follow cursors past 250 and deduplicate items", async (t) => {
  const storefront = createRequestStorefront({
    request: new Request("https://store.example/fr-fr/products/chair"),
    env: { PUBLIC_STORE_DOMAIN: "store.example" } as Env,
    cache: new InMemoryCache(),
    waitUntil: () => undefined,
  });
  const graphql = t.mock.method(
    storefront,
    "graphql",
    async (
      _query: unknown,
      { variables }: { variables: { handle: string; after: string | null } },
    ) => {
      assert.equal(variables.handle, "chair");
      const lastPage = variables.after === "cursor-250";
      assert.equal(variables.after, lastPage ? "cursor-250" : null);
      return {
        data: {
          product: {
            variants: {
              nodes: lastPage
                ? [{ id: "250" }, { id: "251" }]
                : Array.from({ length: 250 }, (_, index) => ({
                    id: String(index + 1),
                  })),
              pageInfo: {
                hasNextPage: !lastPage,
                endCursor: lastPage ? "cursor-251" : "cursor-250",
              },
            },
          },
        },
      };
    },
  );

  const variants = await loadProductSeoVariants(storefront, "chair");
  assert.equal(graphql.mock.callCount(), 2);
  assert.equal(variants?.length, 251);
  assert.equal(variants?.at(-1)?.id, "251");
});

test("product SEO variants fall back when a later page fails or repeats its cursor", async (t) => {
  const storefront = createRequestStorefront({
    request: new Request("https://store.example/products/chair"),
    env: { PUBLIC_STORE_DOMAIN: "store.example" } as Env,
    cache: new InMemoryCache(),
    waitUntil: () => undefined,
  });
  const page = {
    data: {
      product: {
        variants: {
          nodes: [{ id: "1" }],
          pageInfo: { hasNextPage: true, endCursor: "same-cursor" },
        },
      },
    },
  };
  let failNextPage = false;
  const graphql = t.mock.method(
    storefront,
    "graphql",
    async (
      _query: unknown,
      { variables }: { variables: { after: string | null } },
    ) =>
      failNextPage && variables.after
        ? { data: null, errors: [{ message: "Failed to load next page" }] }
        : page,
  );
  assert.equal(await loadProductSeoVariants(storefront, "chair"), undefined);
  assert.equal(graphql.mock.callCount(), 2);

  failNextPage = true;
  assert.equal(await loadProductSeoVariants(storefront, "chair"), undefined);
  assert.equal(graphql.mock.callCount(), 4);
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
