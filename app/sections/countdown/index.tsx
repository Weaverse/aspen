import {
  createSchema,
  IMAGES_PLACEHOLDERS,
} from "@weaverse/hydrogen/react-router";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import { forwardRef } from "react";
import { backgroundInputs } from "~/components/background-image";
import { overlayInputs } from "~/components/overlay";
import type { SectionProps } from "~/components/section";
import { Section } from "~/components/section";
import { useTranslatedText } from "~/hooks/use-translated-text";
import { cn } from "~/utils/cn";
import { sectionImageSource } from "~/utils/section-placeholder";

const variants = cva("flex items-start justify-center lg:items-end", {
  variants: {
    height: {
      small: "lg:h-[620px]",
      medium: "lg:h-[840px]",
      large: "lg:h-[840px]",
      full: "min-h-screen",
    },
    defaultVariants: {
      height: "small",
    },
  },
});

interface CountdownProps extends VariantProps<typeof variants>, SectionProps {
  scenario?: "scenario1" | "scenario2";
  style2VerticalPadding?: number;
  style2Heading?: string;
  style2Description?: string;
}

const isStyle1 = (data: CountdownProps) => data.scenario !== "scenario2";
const countdownBackgroundInputs = backgroundInputs.map((input) => {
  if (input.name === "backgroundImage") {
    return { ...input, condition: isStyle1 };
  }
  if (input.name === "backgroundFit" || input.name === "backgroundPosition") {
    return {
      ...input,
      condition: (data: CountdownProps) =>
        isStyle1(data) && Boolean(data.backgroundImage),
    };
  }
  return input;
});
const countdownOverlayInputs = overlayInputs.map((input) => ({
  ...input,
  condition:
    input.name === "enableOverlay"
      ? isStyle1
      : (data: CountdownProps) => isStyle1(data) && Boolean(data.enableOverlay),
}));

const Countdown = forwardRef<HTMLElement, CountdownProps>((props, ref) => {
  const translateText = useTranslatedText();
  const {
    children,
    height,
    scenario = "scenario1",
    style2VerticalPadding = 56,
    style2Heading = "Countdown heading",
    style2Description = "Add details about your promotion.",
    ...rest
  } = props;
  const isScenario2 = scenario === "scenario2";

  return (
    <Section
      ref={ref}
      {...rest}
      verticalPadding="none"
      backgroundImage={
        isScenario2
          ? undefined
          : sectionImageSource(
              rest.backgroundImage,
              IMAGES_PLACEHOLDERS.banner_1,
            )
      }
      backgroundColor={
        isScenario2 ? rest.backgroundColor || "#F4EFEB" : rest.backgroundColor
      }
      enableOverlay={isScenario2 ? false : rest.enableOverlay}
      className={cn(rest.className, isScenario2 && "bg-[#f4efeb]")}
    >
      <div
        className={cn(
          isScenario2
            ? "flex min-h-[456px] items-center justify-center md:min-h-[175px]"
            : cn(
                variants({ height }),
                "md:max-lg:min-h-[620px] md:max-lg:items-end",
              ),
        )}
        style={
          isScenario2
            ? {
                paddingTop: style2VerticalPadding,
                paddingBottom: style2VerticalPadding,
              }
            : undefined
        }
      >
        <div
          className={cn(
            "grid w-full grid-cols-1",
            isScenario2
              ? "mx-auto max-w-[1360px] items-center gap-y-8 px-5 md:grid-cols-[minmax(0,1fr)_auto_220px] md:gap-x-12 md:gap-y-0 md:px-0"
              : "countdown-wrapper mx-auto max-w-[1440px] gap-y-6 py-10 md:max-lg:py-12 lg:grid-cols-[repeat(2,minmax(0,684px))] lg:gap-x-[72px] lg:gap-y-8 lg:pt-0 lg:pb-12",
            !isScenario2 &&
              rest.width === "full" &&
              "max-lg:px-(--page-padding)",
            !isScenario2 &&
              "md:max-lg:[&_.subheading]:justify-start md:max-lg:[&_.paragraph]:max-w-none md:max-lg:[&_.paragraph]:text-left md:max-lg:[&_.paragraph]:text-2xl md:max-lg:[&_.paragraph]:leading-[1.2] md:max-lg:[&_.button-countdown]:mt-0",
            isScenario2
              ? "[&_.button-countdown]:order-3 md:[&_.button-countdown]:col-start-3 md:[&_.button-countdown]:row-start-1 [&_.countdown--timer]:order-2 md:[&_.countdown--timer]:col-start-2 md:[&_.countdown--timer]:row-start-1 [&_.paragraph]:hidden [&_.subheading]:hidden"
              : "[&_.button-countdown]:order-4 [&_.button-countdown]:mt-1 [&_.button-countdown]:h-fit lg:[&_.button-countdown]:col-start-2 lg:[&_.button-countdown]:row-start-2 lg:[&_.button-countdown]:mt-[26px] [&_.countdown--timer]:order-2 lg:[&_.countdown--timer]:col-start-1 lg:[&_.countdown--timer]:row-start-2 [&_.paragraph]:order-3 [&_.paragraph]:min-w-0 lg:[&_.paragraph]:font-heading lg:[&_.paragraph]:font-normal lg:[&_.paragraph]:[line-height:normal] lg:[&_.paragraph.text-base]:text-2xl lg:[&_.paragraph.text-base]:leading-[normal] lg:[&_.paragraph]:col-start-2 lg:[&_.paragraph]:row-start-1 [&_.subheading]:order-1 lg:[&_.subheading]:col-start-1 lg:[&_.subheading]:row-start-1",
          )}
        >
          {isScenario2 && (
            <div className="order-1 flex flex-col gap-3 md:col-start-1 md:row-start-1">
              <h2 className="max-w-[300px] text-[30px] leading-[1.05] md:text-[36px]">
                {translateText(
                  style2Heading,
                  "themeContent.sectionsCountdownIndex.style2Heading",
                )}
              </h2>
              <p className="text-[11px] opacity-70 md:text-xs">
                {translateText(
                  style2Description,
                  "themeContent.sectionsCountdownIndex.style2Description",
                )}
              </p>
            </div>
          )}
          {children}
        </div>
      </div>
    </Section>
  );
});

export default Countdown;

export const schema = createSchema({
  type: "countdown",
  title: "Countdown",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0969/1650/4944/files/aspen-countdown.v1.webp?v=1798079425",
  settings: [
    {
      group: "Layout",
      inputs: [
        {
          type: "toggle-group",
          name: "scenario",
          label: "Layout",
          defaultValue: "scenario1",
          configs: {
            options: [
              { value: "scenario1", label: "Style 1" },
              { value: "scenario2", label: "Style 2" },
            ],
          },
        },
        {
          type: "select",
          name: "width",
          label: "Content width",
          configs: {
            options: [
              { value: "full", label: "Full page" },
              { value: "stretch", label: "Stretch" },
              { value: "fixed", label: "Fixed" },
            ],
          },
          defaultValue: "fixed",
        },
        {
          type: "select",
          name: "height",
          label: "Section height",
          configs: {
            options: [
              { value: "small", label: "Small" },
              { value: "medium", label: "Medium" },
              { value: "large", label: "Large" },
              { value: "full", label: "Fullscreen" },
            ],
          },
          defaultValue: "large",
          condition: "scenario.eq.scenario1",
        },
        {
          type: "range",
          name: "style2VerticalPadding",
          label: "Vertical padding",
          configs: {
            min: 0,
            max: 200,
            step: 8,
            unit: "px",
          },
          defaultValue: 80,
          condition: "scenario.eq.scenario2",
        },
        {
          type: "text",
          name: "style2Heading",
          label: "Style 2 heading",
          defaultValue: "Countdown heading",
          condition: "scenario.eq.scenario2",
        },
        {
          type: "text",
          name: "style2Description",
          label: "Style 2 description",
          defaultValue: "Add details about your promotion.",
          condition: "scenario.eq.scenario2",
        },
        {
          type: "range",
          name: "borderRadius",
          label: "Border radius",
          configs: {
            min: 0,
            max: 40,
            step: 2,
            unit: "px",
          },
          defaultValue: 0,
        },
      ],
    },
    { group: "Background", inputs: countdownBackgroundInputs },
    { group: "Overlay", inputs: countdownOverlayInputs },
  ],
  childTypes: [
    "subheading--countdown",
    "paragraph",
    "countdown--timer",
    "button--countdown",
  ],
  presets: {
    backgroundImage: IMAGES_PLACEHOLDERS.banner_1,
    width: "full",
    height: "medium",
    enableOverlay: true,
    overlayColor: "#1B1B19",
    overlayOpacity: 36,
    style2VerticalPadding: 56,
    style2Heading: "Countdown heading",
    style2Description: "Add details about your promotion.",
    children: [
      {
        type: "subheading--countdown",
        content: "Your promotion",
        size: "2xl",
        color: "#FEF4EB",
        backgroundColor: "#434343",
      },
      {
        type: "paragraph",
        content: "Add details about your promotion.",
        width: "full",
        textSize: "2xl",
        color: "#FEF4EB",
      },
      {
        type: "countdown--timer",
        textColor: "#FEF4EB",
        scenario1MobileNumberSize: 48,
        scenario1DesktopNumberSize: 80,
        scenario2MobileNumberSize: 36,
        scenario2DesktopNumberSize: 48,
        mobileLabelSize: 10,
        scenario1DesktopLabelSize: 14,
        desktopLabelSize: 12,
        showLabels: true,
      },
      {
        type: "button--countdown",
        text: "DISCOVER NOW",
        style2Text: "Shop Now",
        to: "/products",
        alignment: "left",
        style2Alignment: "center",
        variant: "custom",
        backgroundColor: "#FEF4EB",
        textColor: "#343231",
        borderColor: "#FEF4EB",
        backgroundColorHover: "#EDE6DF",
        textColorHover: "#343231",
        borderColorHover: "#FEF4EB",
        style2BackgroundColor: "#514A45",
        style2TextColor: "#FFFFFF",
        style2BorderColor: "#514A45",
        style2BackgroundColorHover: "#403A36",
        style2TextColorHover: "#FFFFFF",
        style2BorderColorHover: "#403A36",
      },
    ],
  },
});
