import { createSchema, useTranslation } from "@weaverse/hydrogen/react-router";
import { forwardRef } from "react";
import { useLoaderData } from "react-router";
import { Link } from "~/components/link";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import type { PageDetailsQuery } from "~/graphql/storefront-types";

interface PageProps extends SectionProps {}

const Page = forwardRef<HTMLElement, PageProps>((props, ref) => {
  const { t } = useTranslation();
  const { page } = useLoaderData<PageDetailsQuery>();

  if (page) {
    return (
      <Section ref={ref} {...props}>
        <div className="mb-4 flex items-center justify-center gap-2 text-body-subtle">
          <Link to="/" className="underline-offset-4 hover:underline">
            {t("navigation.home")}
          </Link>
          <span>/</span>
          <span>{t("search.pages")}</span>
          <span>/</span>
          <span>{page.title}</span>
        </div>
        <h1 className="h2 mb-8 text-center md:mb-16">{page.title}</h1>
        <div
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: page.body }}
          className="prose mx-auto max-w-3xl border-line-subtle border-t"
        />
      </Section>
    );
  }
  return <Section ref={ref} {...props} />;
});

export default Page;

export const schema = createSchema({
  type: "page",
  title: "Page",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0969/1650/4944/files/aspen-page.v1.webp?v=1798452868",
  limit: 1,
  enabledOn: {
    pages: ["PAGE"],
  },
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs.filter(
        (input) => input.name !== "gap" && input.name !== "borderRadius",
      ),
    },
  ],
});
