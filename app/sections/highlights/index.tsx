import { createSchema } from "@weaverse/hydrogen/react-router";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import { forwardRef } from "react";
import type { SectionProps } from "~/components/section";
import { layoutInputs, Section } from "~/components/section";
import { cn } from "~/utils/cn";

export interface HighlightsProps extends VariantProps<typeof variants> {
  backgroundColor?: string;
}

let variants = cva("w-full", {
  variants: {
    alignment: {
      left: "text-left",
      center: "text-center",
      right: "text-right",
    },
  },
  defaultVariants: {
    alignment: "center",
  },
});

let Highlights = forwardRef<HTMLElement, HighlightsProps & SectionProps>(
  (props, ref) => {
    let {
      children,
      backgroundColor = "#FFFFFF",
      alignment,
      verticalPadding: _verticalPadding,
      containerClassName,
      ...rest
    } = props;

    return (
      <Section
        ref={ref}
        {...rest}
        className={cn(variants({ alignment }), "max-md:px-5")}
        containerClassName={cn(containerClassName, "py-20!")}
        style={{ backgroundColor }}
      >
        <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-[#9D9D9D] [&>*]:border-[#DEDEDE] [&>*]:border-b [&>*:last-child]:border-b-0 md:grid-cols-3 md:[&>*]:border-b-0 md:[&>*+*]:border-l">
          {children}
        </div>
      </Section>
    );
  },
);

export default Highlights;

export let schema = createSchema({
  type: "highlights",
  title: "Highlights",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0969/1650/4944/files/aspen-highlights.v1.webp?v=1798079424",
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs.filter(
        (inp) =>
          inp.name !== "divider" &&
          inp.name !== "borderRadius" &&
          inp.name !== "verticalPadding",
      ),
    },
    {
      group: "Colors",
      inputs: [
        {
          type: "color",
          name: "backgroundColor",
          label: "Background Color",
          defaultValue: "#FFFFFF",
        },
      ],
    },
  ],
  childTypes: ["highlights-badge", "subheading", "paragraph"],
  presets: {
    width: "fixed",
    gap: 0,
    alignment: "center",
    backgroundColor: "#FFFFFF",
    children: [
      {
        type: "highlights-badge",
        iconType: "circle",
        showIcon: true,
        badgeTextColor: "#29231E",
        headingContent: "Promotion heading",
        headingTagName: "h6",
        color: "#29231E",
        weight: "400",
        description: "Describe a highlight of your store.",
        linkText: "Explore More",
        linkTo: "/products",
      },
      {
        type: "highlights-badge",
        iconType: "square",
        showIcon: true,
        badgeTextColor: "#29231E",
        headingContent: "Promotion heading",
        headingTagName: "h6",
        color: "#29231E",
        weight: "400",
        description: "Describe a highlight of your store.",
        linkText: "Explore More",
        linkTo: "/products",
      },
      {
        type: "highlights-badge",
        iconType: "triangle",
        showIcon: true,
        badgeTextColor: "#29231E",
        headingContent: "Highlight heading",
        headingTagName: "h6",
        color: "#29231E",
        weight: "400",
        description: "Describe a highlight of your store.",
        linkText: "Explore More",
        linkTo: "/products",
      },
    ],
  },
});
