import type { WeaverseComponentSchema } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { createContext, forwardRef, useContext, useMemo } from "react";
import { sectionBackgroundInputs } from "~/components/background-image";
import { overlayInputs } from "~/components/overlay";
import type { SectionProps } from "~/components/section";
import { layoutInputs, Section } from "~/components/section";

// Accordion Context
const DEFAULT_BACKGROUND_COLOR = "#EAEAEA";

interface AccordionContextValue {
  layout: "column" | "row";
}

const AccordionContext = createContext<AccordionContextValue | undefined>(
  undefined,
);

const AccordionProvider = AccordionContext.Provider;

export function useAccordionContext() {
  const context = useContext(AccordionContext);
  if (!context) {
    return { layout: "column" as const };
  }
  return context;
}

// Accordion Section Props
interface AccordionSectionProps extends SectionProps {
  accordionLayout: "column" | "row";
}

const AccordionSection = forwardRef<HTMLElement, AccordionSectionProps>(
  (props, ref) => {
    let { accordionLayout, children, backgroundColor, ...rest } = props;

    // Memoize context value to prevent unnecessary re-renders
    const contextValue = useMemo(
      () => ({ layout: accordionLayout }),
      [accordionLayout],
    );

    return (
      <Section
        ref={ref}
        {...rest}
        width="full"
        verticalPadding="none"
        backgroundColor={backgroundColor ?? DEFAULT_BACKGROUND_COLOR}
        backgroundFor="section"
      >
        <AccordionProvider value={contextValue}>
          <div
            className={clsx(
              "mx-auto grid h-full w-full max-w-[1440px] items-start px-5 py-10 md:px-10 md:py-20",
              accordionLayout === "row"
                ? "grid-cols-1 gap-10 md:gap-16"
                : "grid-cols-1 gap-10 md:grid-cols-2",
            )}
          >
            {children}
          </div>
        </AccordionProvider>
      </Section>
    );
  },
);

export default AccordionSection;

export const schema: WeaverseComponentSchema = {
  type: "accordion",
  title: "Accordion",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0969/1650/4944/files/aspen-accordion.v1.webp?v=1798079425",
  settings: [
    {
      group: "Accordion layout",
      inputs: [
        {
          type: "toggle-group",
          name: "accordionLayout",
          label: "Accordion layout",
          defaultValue: "column",
          configs: {
            options: [
              { value: "column", label: "Style 1" },
              { value: "row", label: "Style 2" },
            ],
          },
        },
      ],
    },
    {
      group: "Accordion settings",
      inputs: [
        ...layoutInputs.filter(
          (input) =>
            input.name !== "gap" &&
            input.name !== "verticalPadding" &&
            input.name !== "borderRadius",
        ),
        ...sectionBackgroundInputs(DEFAULT_BACKGROUND_COLOR),
        ...overlayInputs,
      ],
    },
  ],
  childTypes: ["content-information", "accordion-group"],
  presets: {
    width: "full",
    backgroundColor: DEFAULT_BACKGROUND_COLOR,
    backgroundFor: "section",
    accordionLayout: "column",
    children: [
      {
        type: "content-information",
      },
      {
        type: "accordion-group",
      },
    ],
  },
};
