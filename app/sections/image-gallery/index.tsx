import { createSchema } from "@weaverse/hydrogen/react-router";
import { forwardRef } from "react";
import type { SectionProps } from "~/components/section";
import { Section, sectionSettings } from "~/components/section";

type ImageGalleryProps = SectionProps;

const ImageGallery = forwardRef<HTMLElement, ImageGalleryProps>(
  (props, ref) => {
    const { children, ...rest } = props;
    return (
      <Section ref={ref} {...rest}>
        {children}
      </Section>
    );
  },
);

export default ImageGallery;

export const schema = createSchema({
  type: "image-gallery",
  title: "Image gallery",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0969/1650/4944/files/aspen-image-gallery.v1.webp?v=1798079425",
  childTypes: ["subheading", "heading", "paragraph", "image-gallery--items"],
  settings: sectionSettings,
  presets: {
    children: [
      {
        type: "heading",
        content: "Image Gallery",
      },
      {
        type: "paragraph",
        content:
          "Showcase your chosen images. This visual focus will enhance user engagement and understanding of your offerings.",
      },
      {
        type: "image-gallery--items",
      },
    ],
  },
});
