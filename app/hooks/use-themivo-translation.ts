import {
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import { useRouteLoaderData } from "react-router";
import type { RootLoader } from "~/root";
import { THEMIVO_TRANSLATION_KEYS } from "~/utils/themivo-translations";

export function useThemivoWishlistAppearance() {
  return useThemeSettings()?.pcardWishlistAppearance === "themivo";
}

export function useThemivoTranslation({ respectAppearance = true } = {}) {
  const { t } = useTranslation();
  const useThemivoAppearance = useThemivoWishlistAppearance();
  const appearance = useRouteLoaderData<RootLoader>("root")?.themivoAppearance;
  return (
    key: string,
    values?: Record<string, string | number>,
    fallback = key,
  ) => {
    if (respectAppearance && !useThemivoAppearance) {
      return t(fallback, values);
    }
    const vendorKey =
      THEMIVO_TRANSLATION_KEYS[key as keyof typeof THEMIVO_TRANSLATION_KEYS];
    const template = vendorKey && appearance?.translations[vendorKey];
    if (!template) {
      return t(fallback, values);
    }
    return template.replace(/\{(\w+)\}/g, (match, name) =>
      String(values?.[name] ?? match),
    );
  };
}
