import type { WeaverseComponentSchema } from "@weaverse/hydrogen/react-router";
import { createContext, forwardRef, useContext } from "react";
import { sectionBackgroundInputs } from "~/components/background-image";
import type { SectionProps } from "~/components/section";
import { layoutInputs, Section } from "~/components/section";
import { cn } from "~/utils/cn";
import {
  DEFAULT_COLLECTION_CARD_OVERLAY_COLOR,
  DEFAULT_COLLECTION_CARD_OVERLAY_OPACITY,
  DEFAULT_SHOWCASE_MOBILE_EFFECT_COLOR,
  DEFAULT_SHOWCASE_MOBILE_EFFECT_OPACITY,
} from "./collection-card-overlay";

export type CollectionListLayout = "grid" | "slider" | "showcase";
export const DEFAULT_SHOWCASE_HOVER_ZOOM = 102;

interface CollectionListDynamicProps extends SectionProps {
  layout?: CollectionListLayout;
  gridSpacingMobile?: number;
  gridSpacingTablet?: number;
  gridSpacingDesktop?: number;
  overlayColor?: string;
  overlayOpacity?: number;
  showcaseHoverZoom?: number;
  showcaseMobileEffectColor?: string;
  showcaseMobileEffectOpacity?: number;
}

interface CollectionListLayoutContextValue {
  layout: CollectionListLayout;
  isLegacyLayout: boolean;
  overlayColor?: string;
  overlayOpacity?: number;
  showcaseHoverZoom?: number;
  showcaseMobileEffectColor?: string;
  showcaseMobileEffectOpacity?: number;
}

interface CollectionListSettingsData {
  layout?: CollectionListLayout;
  children?: Array<{
    type?: string;
    layout?: CollectionListLayout;
  }>;
}

const supportsCustomOverlay = (data: CollectionListSettingsData) => {
  if (data.layout) {
    return data.layout !== "slider";
  }
  const legacyLayout = data.children?.find(
    (child) => child.type === "collection-list-dynamic-items",
  )?.layout;
  return (legacyLayout ?? "grid") !== "slider";
};

const isShowcaseLayout = (data: CollectionListSettingsData) => {
  if (data.layout) {
    return data.layout === "showcase";
  }
  const legacyLayout = data.children?.find(
    (child) => child.type === "collection-list-dynamic-items",
  )?.layout;
  return legacyLayout === "showcase";
};

const isGridLayout = (data: CollectionListSettingsData) => {
  const legacyLayout = data.children?.find(
    (child) => child.type === "collection-list-dynamic-items",
  )?.layout;
  // Inspector snapshots may only contain child IDs. Keep generic spacing
  // available until a grid layout is explicitly known, rather than guessing.
  return (data.layout ?? legacyLayout) === "grid";
};

const CollectionListLayoutContext =
  createContext<CollectionListLayoutContextValue>({
    layout: "grid",
    isLegacyLayout: true,
  });

export const useCollectionListLayout = () =>
  useContext(CollectionListLayoutContext);

export function resolveCollectionListLayout(
  layout?: CollectionListLayout,
  legacyLayout?: CollectionListLayout,
) {
  return layout ?? legacyLayout ?? "grid";
}

let CollectionListDynamic = forwardRef<HTMLElement, CollectionListDynamicProps>(
  (props, ref) => {
    let {
      children,
      className,
      layout,
      overlayColor,
      overlayOpacity,
      showcaseHoverZoom,
      showcaseMobileEffectColor,
      showcaseMobileEffectOpacity,
      verticalPadding = "medium",
      gap,
      gridSpacingMobile = 40,
      gridSpacingTablet = 64,
      gridSpacingDesktop = 72,
      style,
      ...rest
    } = props;
    const usesDesignPadding = verticalPadding === "medium";
    const resolvedLayout = resolveCollectionListLayout(layout);

    return (
      <CollectionListLayoutContext.Provider
        value={{
          layout: resolvedLayout,
          isLegacyLayout: layout === undefined,
          overlayColor,
          overlayOpacity,
          showcaseHoverZoom,
          showcaseMobileEffectColor,
          showcaseMobileEffectOpacity,
        }}
      >
        <Section
          ref={ref}
          {...rest}
          style={
            {
              ...style,
              "--collections-grid-gap-mobile": `${gridSpacingMobile}px`,
              "--collections-grid-gap-tablet": `${gridSpacingTablet}px`,
              "--collections-grid-gap-desktop": `${gridSpacingDesktop}px`,
            } as React.CSSProperties
          }
          backgroundFor="section"
          className={cn(
            "overflow-x-clip",
            "max-md:has-[[data-collection-layout=grid]]:[--page-padding:calc(var(--spacing)*5)] md:max-lg:has-[[data-collection-layout=grid]]:[--page-padding:calc(var(--spacing)*8)]",
            "max-md:has-[[data-collection-layout=showcase]]:[--page-padding:calc(var(--spacing)*5)]",
            className,
          )}
          containerClassName={cn(
            "flex flex-col",
            usesDesignPadding && "py-20",
            "max-md:has-[[data-collection-layout=showcase]]:space-y-10 md:max-lg:has-[[data-collection-layout=showcase]]:space-y-18",
            "has-[[data-collection-layout=grid]]:space-y-(--collections-grid-gap-mobile) md:has-[[data-collection-layout=grid]]:space-y-(--collections-grid-gap-tablet) lg:has-[[data-collection-layout=grid]]:space-y-(--collections-grid-gap-desktop)",
          )}
          gap={gap}
          overflow="unset"
          verticalPadding={usesDesignPadding ? "none" : verticalPadding}
        >
          {children}
        </Section>
      </CollectionListLayoutContext.Provider>
    );
  },
);

export default CollectionListDynamic;

export let schema: WeaverseComponentSchema = {
  type: "feature-collection",
  title: "Featured collections",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0969/1650/4944/files/aspen-feature-collection.v1.webp?v=1798079424",
  childTypes: ["collection-content-dynamic", "collection-list-dynamic-items"],
  settings: [
    {
      group: "Layout",
      inputs: [
        {
          type: "select",
          name: "layout",
          label: "Layout",
          shouldRevalidate: true,
          helpText:
            "Style 1 always shows 6 cards. Style 3 always shows 3 cards.",
          configs: {
            options: [
              { value: "grid", label: "Style 1" },
              { value: "slider", label: "Style 2" },
              { value: "showcase", label: "Style 3" },
            ],
          },
        },
      ],
    },
    {
      group: "Background",
      inputs: sectionBackgroundInputs(),
    },
    {
      group: "Collection card",
      inputs: [
        {
          type: "color",
          name: "overlayColor",
          label: "Effect color",
          helpText: "Style 3: desktop only. Style 1: all screen sizes.",
          condition: supportsCustomOverlay,
          defaultValue: DEFAULT_COLLECTION_CARD_OVERLAY_COLOR,
        },
        {
          type: "range",
          name: "overlayOpacity",
          label: "Effect opacity",
          helpText: "Style 3: desktop only. Style 1: all screen sizes.",
          condition: supportsCustomOverlay,
          configs: {
            min: 0,
            max: 100,
            step: 1,
            unit: "%",
          },
          defaultValue: DEFAULT_COLLECTION_CARD_OVERLAY_OPACITY,
        },
        {
          type: "color",
          name: "showcaseMobileEffectColor",
          label: "Effect color — tablet & mobile",
          condition: isShowcaseLayout,
          defaultValue: DEFAULT_SHOWCASE_MOBILE_EFFECT_COLOR,
        },
        {
          type: "range",
          name: "showcaseMobileEffectOpacity",
          label: "Effect opacity — tablet & mobile",
          condition: isShowcaseLayout,
          configs: { min: 0, max: 100, step: 1, unit: "%" },
          defaultValue: DEFAULT_SHOWCASE_MOBILE_EFFECT_OPACITY,
        },
        {
          type: "range",
          name: "showcaseHoverZoom",
          label: "Hover image zoom",
          condition: isShowcaseLayout,
          configs: {
            min: 100,
            max: 120,
            step: 1,
            unit: "%",
          },
          defaultValue: DEFAULT_SHOWCASE_HOVER_ZOOM,
        },
      ],
    },
    {
      group: "Collection List",
      inputs: [
        ...layoutInputs
          .filter(
            (inp) => inp.name !== "divider" && inp.name !== "borderRadius",
          )
          .map((input) =>
            input.name === "gap"
              ? {
                  ...input,
                  condition: (data: CollectionListSettingsData) =>
                    !isGridLayout(data),
                  helpText:
                    "Style 3 uses this gap on desktop. Header-to-cards spacing is 40px on mobile and 72px on tablet.",
                }
              : input,
          ),
        ...(
          [
            ["gridSpacingDesktop", "Header-to-cards spacing — desktop", 72],
            ["gridSpacingTablet", "Header-to-cards spacing — tablet", 64],
            ["gridSpacingMobile", "Header-to-cards spacing — mobile", 40],
          ] as const
        ).map(([name, label, defaultValue]) => ({
          type: "range" as const,
          name,
          label,
          condition: isGridLayout,
          defaultValue,
          configs: { min: 0, max: 160, step: 4, unit: "px" },
        })),
      ],
    },
  ],
  presets: {
    layout: "grid",
    overlayColor: DEFAULT_COLLECTION_CARD_OVERLAY_COLOR,
    overlayOpacity: DEFAULT_COLLECTION_CARD_OVERLAY_OPACITY,
    showcaseHoverZoom: DEFAULT_SHOWCASE_HOVER_ZOOM,
    gap: 64,
    width: "fixed",
    verticalPadding: "medium",
    children: [
      {
        type: "collection-content-dynamic",
        displayMode: "vertical",
        contentPosition: "center",
        gap: 28,
        headingContent: "EXPLORE COLLECTIONS",
        headingTagName: "h2",
        weight: "400",
        letterSpacing: "tight",
        alignment: "center",
        paragraphContent: "Add a description for this section.",
        paragraphAlignment: "center",
        paragraphWidth: "narrow",
        buttonContent: "EXPLORE NOW",
        to: "/collections",
        variant: "decor",
        sliderHeadingContent: "COLLECTIONS",
        sliderButtonContent: "VIEW ALL",
        sliderTo: "/collections",
      },
      {
        type: "collection-list-dynamic-items",
        gap: 16,
        desktopGap: 20,
        collectionNameColor: "#FEF4EB",
        collectionBackgroundColor: "#7F7866",
      },
    ],
  },
};
