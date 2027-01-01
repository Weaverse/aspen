import type {
  Article,
  Blog,
  Collection,
  Image,
  Page,
  Product,
  ShopPolicy,
} from "@shopify/hydrogen/storefront-api-types";
import type {
  BreadcrumbList,
  CollectionPage,
  Product as ProductSchema,
  ProductGroup,
} from "schema-dts";
import type { ProductQuery, ShopFragment } from "~/graphql/storefront-types";
import type { ProductSeoVariantsQuery } from "~/graphql/queries";
import { getLocaleSegment } from "~/utils/locale";
import type { SeoConfig } from "~/utils/seo-meta";

function shopDescription(description: ShopFragment["description"] | undefined) {
  return description?.trim() ? truncate(description) : "";
}

function root({
  shop,
  refundPolicyHandle,
  url,
}: {
  shop: ShopFragment;
  refundPolicyHandle?: string;
  url: Request["url"];
}): SeoConfig {
  const requestUrl = new URL(url);
  const locale = getLocaleSegment(requestUrl.pathname);
  const localePath = locale ? `/${locale}` : "";
  return {
    title: shop?.name,
    siteName: shop?.name,
    titleTemplate: shop?.name ? `%s | ${shop.name}` : "%s",
    description: shopDescription(shop?.description),
    descriptionIsLiteral: true,
    handle: "@weaverse",
    url,
    robots: {
      noIndex: false,
      noFollow: false,
    },
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: shop.name,
      logo: shop.brand?.logo?.image?.url,
      hasMerchantReturnPolicy: refundPolicyHandle
        ? {
            "@type": "MerchantReturnPolicy",
            merchantReturnLink: new URL(
              `${localePath}/policies/${encodeURIComponent(refundPolicyHandle)}`,
              requestUrl,
            ).href,
          }
        : undefined,
      sameAs: [
        "https://twitter.com/weaverseio",
        "https://facebook.com/weaverse",
        "https://instagram.com/weaverse.io",
        "https://youtube.com/@weaverse",
      ],
      url,
      potentialAction: {
        "@type": "SearchAction",
        target: `${url}search?q={search_term}`,
        query: "required name='search_term'",
      },
    },
  };
}

function home({
  shop,
}: {
  shop?: Pick<ShopFragment, "name" | "description">;
}): SeoConfig {
  return {
    title: "seo.home",
    titleTemplate: shop?.name ? `%s | ${shop.name}` : "%s",
    description: shopDescription(shop?.description),
    descriptionIsLiteral: true,
    robots: {
      noIndex: false,
      noFollow: false,
    },
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "seo.homePage",
    },
  };
}

type SeoVariants = NonNullable<
  ProductSeoVariantsQuery["product"]
>["variants"]["nodes"];

function getSchemaVariantProperty(optionName: string) {
  switch (optionName.trim().toLowerCase()) {
    case "color":
    case "colour":
    case "couleur":
      return "color";
    case "size":
    case "taille":
    case "tamaño":
    case "talla":
      return "size";
    case "material":
    case "matériau":
    case "matière":
      return "material";
    case "pattern":
    case "motif":
    case "patrón":
      return "pattern";
    default:
      return undefined;
  }
}

function getGtin(barcode?: string | null) {
  const value = barcode?.trim();
  if (!value || !/^(?:\d{8}|\d{12,14})$/.test(value) || /^0+$/.test(value)) {
    return undefined;
  }

  const digits = Array.from(value, Number).reverse();
  const sum = digits.reduce(
    (total, digit, index) => total + digit * (index % 2 === 0 ? 1 : 3),
    0,
  );
  return sum % 10 === 0 ? value : undefined;
}

function productJsonLd({
  product: productData,
  seoVariants,
  url,
}: {
  product: NonNullable<ProductQuery["product"]>;
  seoVariants?: SeoVariants;
  url: string;
}): SeoConfig["jsonLd"] {
  const pageUrl = new URL(url);
  pageUrl.search = "";
  pageUrl.hash = "";
  const locale = getLocaleSegment(pageUrl.pathname);
  const localePath = locale ? `/${locale}` : "";
  const groupId = productData.id;
  const description = truncate(
    productData.seo?.description || productData.description,
  );
  const image =
    productData.featuredImage?.url ??
    productData.selectedOrFirstAvailableVariant?.image?.url;
  const brand = productData.vendor
    ? { "@type": "Brand" as const, name: productData.vendor }
    : undefined;
  const selected = productData.selectedOrFirstAvailableVariant;
  const fallbackVariants = selected
    ? [selected, ...productData.adjacentVariants]
    : productData.adjacentVariants;
  const variants: (SeoVariants[number] | NonNullable<typeof selected>)[] =
    seoVariants?.length
      ? seoVariants
      : Array.from(
          new Map(
            fallbackVariants.map((variant) => [variant.id, variant]),
          ).values(),
        );
  const isGroup = variants.length > 1;
  const variantDimensions = new Map<string, Set<string>>();

  const variantSchema = (variant: (typeof variants)[number]): ProductSchema => {
    const variantUrl = new URL(pageUrl);
    const properties: Pick<
      ProductSchema,
      "color" | "size" | "material" | "pattern"
    > = {};
    const customOptions: {
      "@type": "PropertyValue";
      name: string;
      value: string;
    }[] = [];
    for (const { name, value } of variant.selectedOptions) {
      variantUrl.searchParams.set(name, value);
      if (isGroup) {
        const property = getSchemaVariantProperty(name);
        if (property) {
          properties[property] = value;
          const values = variantDimensions.get(property) ?? new Set<string>();
          values.add(value);
          variantDimensions.set(property, values);
        } else {
          customOptions.push({ "@type": "PropertyValue", name, value });
        }
      }
    }
    return {
      "@type": "Product",
      name: isGroup
        ? `${productData.title} - ${variant.title}`
        : productData.title,
      description,
      image: variant.image?.url || image,
      brand,
      sku: variant.sku?.trim() || undefined,
      gtin: "barcode" in variant ? getGtin(variant.barcode) : undefined,
      url: variantUrl.href,
      inProductGroupWithID: isGroup ? groupId : undefined,
      ...properties,
      additionalProperty: customOptions.length ? customOptions : undefined,
      offers: {
        "@type": "Offer",
        availability: variant.availableForSale
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
        price: variant.price.amount,
        priceCurrency: variant.price.currencyCode,
        url: variantUrl.href,
      },
    };
  };

  const variantProducts = variants.map(variantSchema);
  const variesBy = Array.from(variantDimensions)
    .filter(([, values]) => values.size > 1)
    .map(([property]) => `https://schema.org/${property}`);
  const productSchema: ProductSchema | ProductGroup = isGroup
    ? {
        "@type": "ProductGroup",
        name: productData.title,
        description,
        image,
        brand,
        url: pageUrl.href,
        productGroupID: groupId,
        variesBy: variesBy.length ? variesBy : undefined,
        hasVariant: variantProducts,
      }
    : (variantProducts[0] ?? {
        "@type": "Product",
        name: productData.title,
        description,
        image,
        brand,
        url: pageUrl.href,
      });

  return [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "seo.products",
          item: new URL(`${localePath}/products`, pageUrl).href,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: productData.title,
        },
      ],
    },
    { "@context": "https://schema.org", ...productSchema },
  ];
}

function product({
  product: productData,
  seoVariants,
  url,
}: {
  product: ProductQuery["product"];
  seoVariants?: SeoVariants;
  url: Request["url"];
}): SeoConfig {
  const description = truncate(
    productData?.seo?.description ?? productData?.description ?? "",
  );
  const selectedVariant = productData?.selectedOrFirstAvailableVariant;
  const image = productData?.featuredImage ?? selectedVariant?.image;
  return {
    ogType: "product",
    title: productData?.seo?.title ?? productData?.title,
    description,
    media: image ? { ...image, type: "image" } : undefined,
    jsonLd: productData
      ? productJsonLd({ product: productData, seoVariants, url })
      : undefined,
  };
}

type CollectionRequiredFields = Omit<
  Collection,
  "products" | "descriptionHtml" | "metafields" | "image" | "updatedAt"
> & {
  products: { nodes: Pick<Product, "handle">[] };
  image?: null | Pick<Image, "url" | "height" | "width" | "altText">;
  descriptionHtml?: null | Collection["descriptionHtml"];
  updatedAt?: null | Collection["updatedAt"];
  metafields?: null | Collection["metafields"];
};

function collectionJsonLd({
  url,
  collection: collectionData,
}: {
  url: Request["url"];
  collection: CollectionRequiredFields;
}): SeoConfig["jsonLd"] {
  const siteUrl = new URL(url);
  const itemListElement: CollectionPage["mainEntity"] =
    collectionData.products.nodes.map((prod, index) => {
      return {
        "@type": "ListItem",
        position: index + 1,
        url: `/products/${prod.handle}`,
      };
    });

  return [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "seo.collections",
          item: `${siteUrl.host}/collections`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: collectionData.title,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: collectionData?.seo?.title ?? collectionData?.title ?? "",
      description: truncate(
        collectionData?.seo?.description ?? collectionData?.description ?? "",
      ),
      image: collectionData?.image?.url,
      url: `/collections/${collectionData.handle}`,
      mainEntity: {
        "@type": "ItemList",
        itemListElement,
      },
    },
  ];
}

function collection({
  collection: collectionData,
  url,
}: {
  collection: CollectionRequiredFields;
  url: Request["url"];
}): SeoConfig {
  const seoTitle = collectionData?.seo?.title;
  return {
    title: seoTitle?.trim() ? seoTitle : collectionData?.title,
    titleIsLiteral: true,
    description: truncate(
      collectionData?.seo?.description ?? collectionData?.description ?? "",
    ),
    titleTemplate: "seo.collectionTemplate",
    url,
    media: {
      type: "image",
      url: collectionData?.image?.url,
      height: collectionData?.image?.height,
      width: collectionData?.image?.width,
      altText: collectionData?.image?.altText,
    },
    jsonLd: collectionJsonLd({ collection: collectionData, url }),
  };
}

type CollectionListRequiredFields = {
  nodes: Omit<CollectionRequiredFields, "products">[];
};

function collectionsJsonLd({
  url,
  collections,
}: {
  url: Request["url"];
  collections: CollectionListRequiredFields;
}): SeoConfig["jsonLd"] {
  const itemListElement: CollectionPage["mainEntity"] = collections.nodes.map(
    (col, index) => {
      return {
        "@type": "ListItem",
        position: index + 1,
        url: `/collections/${col.handle}`,
      };
    },
  );

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "seo.collections",
    description: "seo.allCollections",
    url,
    mainEntity: {
      "@type": "ItemList",
      itemListElement,
    },
  };
}

function listCollections({
  collections,
  url,
}: {
  collections: CollectionListRequiredFields;
  url: Request["url"];
}): SeoConfig {
  return {
    title: "seo.collections",
    titleTemplate: "seo.collectionsTemplate",
    description: "seo.collectionsDescription",
    url,
    jsonLd: collectionsJsonLd({ collections, url }),
  };
}

function article({
  article: articleData,
  url,
}: {
  article: Pick<
    Article,
    "title" | "contentHtml" | "seo" | "publishedAt" | "excerpt"
  > & {
    image?: null | Pick<
      NonNullable<Article["image"]>,
      "url" | "height" | "width" | "altText"
    >;
  };
  url: Request["url"];
}): SeoConfig {
  return {
    ogType: "article",
    title: articleData?.seo?.title ?? articleData?.title,
    description: truncate(articleData?.seo?.description ?? ""),
    titleTemplate: "seo.journalTemplate",
    url,
    media: {
      type: "image",
      url: articleData?.image?.url,
      height: articleData?.image?.height,
      width: articleData?.image?.width,
      altText: articleData?.image?.altText,
    },
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Article",
      alternativeHeadline: articleData.title,
      articleBody: articleData.contentHtml,
      datePublished: articleData?.publishedAt,
      description: truncate(
        articleData?.seo?.description || articleData?.excerpt || "",
      ),
      headline: articleData?.seo?.title || "",
      image: articleData?.image?.url,
      url,
    },
  };
}

function blog({
  blog: blogData,
  url,
}: {
  blog: Pick<Blog, "seo" | "title">;
  url: Request["url"];
}): SeoConfig {
  const seoTitle = blogData?.seo?.title;
  return {
    title: seoTitle?.trim() ? seoTitle : blogData?.title,
    titleIsLiteral: true,
    description: truncate(blogData?.seo?.description || ""),
    titleTemplate: "seo.blogTemplate",
    url,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Blog",
      name: blogData?.seo?.title || blogData?.title || "",
      description: blogData?.seo?.description || "",
      url,
    },
  };
}

function page({
  page: pageData,
  url,
}: {
  page: Pick<Page, "title" | "seo">;
  url: Request["url"];
}): SeoConfig {
  return {
    description: truncate(pageData?.seo?.description || ""),
    title: pageData?.seo?.title ?? pageData?.title,
    titleTemplate: "seo.pageTemplate",
    url,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: pageData.title,
    },
  };
}

function policy({
  policy: policyData,
  url,
}: {
  policy: Pick<ShopPolicy, "title" | "body">;
  url: Request["url"];
}): SeoConfig {
  return {
    description: truncate(policyData?.body ?? ""),
    title: policyData?.title,
    titleTemplate: "seo.policyTemplate",
    url,
  };
}

function policies({
  policies: policiesData,
  url,
}: {
  policies: Pick<ShopPolicy, "title" | "handle">[];
  url: Request["url"];
}): SeoConfig {
  const origin = new URL(url).origin;
  const itemListElement: BreadcrumbList["itemListElement"] = policiesData
    .filter(Boolean)
    .map((pol, index) => {
      return {
        "@type": "ListItem",
        position: index + 1,
        name: pol.title,
        item: `${origin}/policies/${pol.handle}`,
      };
    });
  return {
    title: "seo.policies",
    titleTemplate: "seo.policiesTemplate",
    description: "seo.policiesDescription",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement,
      },
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        description: "seo.policiesDescription",
        name: "seo.policies",
        url,
      },
    ],
  };
}

export const seoPayload = {
  article,
  blog,
  collection,
  home,
  listCollections,
  page,
  policies,
  policy,
  product,
  root,
};

/**
 * Truncate a string to a given length, adding an ellipsis if it was truncated
 * @param str - The string to truncate
 * @param num - The maximum length of the string
 * @returns The truncated string
 * @example
 * ```js
 * truncate('Hello world', 5) // 'Hello...'
 * ```
 */
function truncate(str: string, num = 155): string {
  if (typeof str !== "string") {
    return "";
  }
  if (str.length <= num) {
    return str;
  }
  return `${str.slice(0, num - 3)}...`;
}
