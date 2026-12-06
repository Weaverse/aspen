import { getWeaverseSeoMeta } from "@weaverse/hydrogen/react-router";
import type { LoaderFunctionArgs, MetaArgs } from "react-router";
import { skipPageRevalidationForStorefrontActions } from "~/utils/revalidation";
import {
  localizedSeoMetaFromMatches,
  withWeaverseSeo,
} from "~/utils/seo-translation";
import { validateWeaverseData, WeaverseContent } from "~/weaverse";

export const shouldRevalidate = skipPageRevalidationForStorefrontActions;

export async function loader({ context }: LoaderFunctionArgs) {
  const weaverseData = await context.weaverse.loadPage({
    type: "CUSTOM",
  });

  validateWeaverseData(weaverseData);

  return {
    weaverseData,
  };
}

export const meta = ({ loaderData, matches }: MetaArgs<typeof loader>) =>
  withWeaverseSeo(
    localizedSeoMetaFromMatches(matches),
    getWeaverseSeoMeta(loaderData?.weaverseData),
  );

export default function Component() {
  return <WeaverseContent />;
}
