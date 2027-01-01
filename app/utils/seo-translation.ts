import type { MetaDescriptor } from "react-router";
import { getSeoMeta, type SeoConfig } from "~/utils/seo-meta";
import enUS from "../locales/en-us.json";

type Match = { id?: string; data?: unknown };

export function getMetaTranslator(matches: Match[]) {
  const root = matches.find(
    (match) => (match.data as { weaverseTheme?: unknown })?.weaverseTheme,
  )?.data as
    | {
        weaverseTheme?: {
          staticContent?: Record<string, unknown>;
          merchantOverrides?: Record<string, unknown>;
        };
      }
    | undefined;
  const theme = root?.weaverseTheme;
  const lookup = (object: unknown, key: string) =>
    key
      .split(".")
      .reduce<unknown>(
        (value, part) =>
          value && typeof value === "object" && Object.hasOwn(value, part)
            ? (value as Record<string, unknown>)[part]
            : undefined,
        object,
      );
  return (key: string, variables: Record<string, string> = {}) => {
    const value =
      lookup(theme?.merchantOverrides, key) ??
      lookup(theme?.staticContent ?? enUS, key);
    return typeof value === "string"
      ? value.replace(
          /\{\{(\w+)\}\}/g,
          (token, name: string) => variables[name] ?? token,
        )
      : key;
  };
}

// Resolve theme SEO keys while preserving titles and descriptions marked as literal.
export function localizedSeoMeta(
  matches: Match[],
  ...configs: (SeoConfig | null | undefined)[]
) {
  const t = getMetaTranslator(matches);
  const resolve = (value: unknown): unknown => {
    if (typeof value === "string" && value.startsWith("seo.")) {
      return t(value);
    }
    if (Array.isArray(value)) {
      return value.map(resolve);
    }
    if (
      value &&
      typeof value === "object" &&
      Object.getPrototypeOf(value) === Object.prototype
    ) {
      return Object.fromEntries(
        Object.entries(value).map(([key, child]) => [key, resolve(child)]),
      );
    }
    return value;
  };
  const root = matches.find(({ id }) => id === "root")?.data as
    | { seo?: SeoConfig }
    | undefined;
  return getSeoMeta(
    { siteName: root?.seo?.siteName },
    ...configs
      .filter((config) => config != null)
      .map(
        ({ descriptionIsLiteral, ...config }) =>
          Object.fromEntries(
            Object.entries(config).map(([key, value]) => [
              key,
              (descriptionIsLiteral && key === "description") ||
              (config.titleIsLiteral && key === "title")
                ? value
                : resolve(value),
            ]),
          ) as SeoConfig,
      ),
  );
}

export function localizedSeoMetaFromMatches(matches: Match[]) {
  return localizedSeoMeta(
    matches,
    ...matches.map(
      (match) => (match.data as { seo?: SeoConfig } | undefined)?.seo,
    ),
  );
}

function isCanonical(descriptor: MetaDescriptor) {
  return (
    "rel" in descriptor &&
    descriptor.rel === "canonical" &&
    "tagName" in descriptor &&
    descriptor.tagName === "link"
  );
}

function metadataKey(descriptor: MetaDescriptor) {
  if ("title" in descriptor) {
    return "title";
  }
  if ("property" in descriptor && typeof descriptor.property === "string") {
    return descriptor.property.toLowerCase();
  }
  if ("name" in descriptor && typeof descriptor.name === "string") {
    return descriptor.name.toLowerCase();
  }
}

/** Use Studio's page metadata alongside the storefront's localized canonical. */
export function withWeaverseSeo(
  routeSeo: MetaDescriptor[],
  weaverseSeo: MetaDescriptor[],
) {
  const hasRouteCanonical = routeSeo.some(isCanonical);
  const studioKeys = new Set(weaverseSeo.map(metadataKey));
  const studioHasImage = studioKeys.has("og:image");

  return [
    ...routeSeo.filter((tag) => {
      const key = metadataKey(tag);
      return (
        !key ||
        (!studioKeys.has(key) &&
          !(studioHasImage && key.startsWith("og:image:")))
      );
    }),
    ...weaverseSeo.filter((tag) => !hasRouteCanonical || !isCanonical(tag)),
  ];
}
