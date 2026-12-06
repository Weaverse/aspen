import { serveAgentsMd } from "@weaverse/hydrogen/react-router";
import type { LoaderFunctionArgs } from "react-router";

export function loader({
  request,
  context: { storefront },
}: LoaderFunctionArgs) {
  return serveAgentsMd({ request, storefront });
}
