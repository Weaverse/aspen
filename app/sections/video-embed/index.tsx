import { createSchema } from "@weaverse/hydrogen/react-router";
import { forwardRef } from "react";
import { sectionBackgroundInputs } from "~/components/background-image";
import type { SectionProps } from "~/components/section";
import { layoutInputs, Section } from "~/components/section";

type VideoEmbedProps = SectionProps;

const VideoEmbed = forwardRef<HTMLElement, VideoEmbedProps>((props, ref) => {
  const { children, ...rest } = props;
  return (
    <Section
      ref={ref}
      {...rest}
      backgroundFor="section"
      containerClassName="flex flex-col"
    >
      {children}
    </Section>
  );
});

export default VideoEmbed;

export const schema = createSchema({
  type: "video-embed",
  title: "Video embed",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0969/1650/4944/files/aspen-video-embed.v1.webp?v=1798079425",
  childTypes: ["video-embed-content", "video-embed--item"],
  settings: [
    {
      group: "Video Embed",
      inputs: layoutInputs,
    },
    { group: "Background", inputs: sectionBackgroundInputs() },
  ],
  presets: {
    gap: 32,
    children: [
      {
        type: "video-embed-content",
      },
      {
        type: "video-embed--item",
      },
    ],
  },
});
