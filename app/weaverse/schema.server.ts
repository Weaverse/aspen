import type { WeaverseThemeSchema } from "@weaverse/hydrogen/react-router";
import enUS from "~/locales/en-us.json";
import navigationLocales from "~/locales/navigation.json";
import type { StoreLocalization } from "~/types/locale";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "~/utils/const";
import pkg from "../../package.json";

export const themeSchema: WeaverseThemeSchema = {
  info: {
    version: pkg.version,
    author: "Weaverse",
    name: "Aspen",
    authorProfilePhoto:
      "https://cdn.shopify.com/s/files/1/0838/0052/3057/files/Weaverse_logo_-_3000x_e2fa8c13-dac2-4dcb-a2c2-f7aaf7a58169.png?v=1698245759",
    documentationUrl: "https://weaverse.io/docs",
    supportUrl: "https://help.weaverse.io/",
  },
  i18n: {
    urlStructure: "url-path",
    defaultLocale: DEFAULT_LOCALE,
    shopLocales: [...SUPPORTED_LOCALES],
    staticContent: enUS,
    translation: true,
  },
  // Studio substitutes only whole-segment parameters; query-based short URLs
  // remain canonical on the storefront. ARTICLE uses Shopify's default pattern.
  routes: {
    BLOG: "/blog/:handle",
  },
  settings: [
    {
      group: "Layout",
      inputs: [
        {
          type: "select",
          label: "Visual system preset",
          name: "designSystemPreset",
          configs: {
            options: [
              { value: "aspen-2026", label: "Aspen 2026" },
              { value: "custom", label: "Custom" },
            ],
          },
          defaultValue: "aspen-2026",
          helpText:
            "Aspen 2026 applies Aspen's default visual tokens. Choose Custom to use the individual settings below.",
        },
        {
          type: "range",
          label: "Page width",
          name: "pageWidth",
          configs: {
            min: 1000,
            max: 1600,
            step: 10,
            unit: "px",
          },
          defaultValue: 1440,
        },
        {
          type: "range",
          label: "Nav height (mobile)",
          name: "navHeightMobile",
          configs: {
            min: 2,
            max: 8,
            step: 1,
            unit: "rem",
          },
          defaultValue: 3,
        },
        {
          type: "range",
          label: "Nav height (tablet)",
          name: "navHeightTablet",
          configs: {
            min: 2,
            max: 8,
            step: 1,
            unit: "rem",
          },
          defaultValue: 4,
        },
        {
          type: "range",
          label: "Nav height (desktop)",
          name: "navHeightDesktop",
          configs: {
            min: 2,
            max: 8,
            step: 1,
            unit: "rem",
          },
          defaultValue: 6,
        },
      ],
    },
    {
      group: "Scrolling announcements",
      inputs: [
        {
          type: "select",
          name: "announcementWidth",
          label: "Announcement width",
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
          type: "range",
          label: "Desktop height",
          name: "topbarHeight",
          configs: {
            min: 44,
            max: 100,
            step: 1,
            unit: "px",
          },
          defaultValue: 56,
        },
        {
          type: "richtext",
          name: "topbarText",
          label: "Content",
          defaultValue: "<p>FREE SHIPPING FOR ORDERS OVER $200USD</p>",
        },
        {
          type: "heading",
          label: "Social links",
        },
        {
          type: "text",
          name: "socialFacebookAnnouncement",
          label: "Facebook",
          defaultValue: "https://www.facebook.com/",
        },
        {
          type: "text",
          name: "socialXAnnouncement",
          label: "X (formerly Twitter)",
          defaultValue: "https://x.com/",
        },
        {
          type: "text",
          name: "socialInstagramAnnouncement",
          label: "Instagram",
          defaultValue: "https://www.instagram.com/",
        },
        {
          type: "text",
          name: "socialYoutubeAnnouncement",
          label: "YouTube",
          defaultValue: "https://www.youtube.com/",
        },
      ],
    },
    {
      group: "Header",
      inputs: [
        {
          type: "select",
          name: "headerWidth",
          label: "Header width",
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
          name: "headerLayout",
          label: "Desktop layout",
          configs: {
            options: [
              { value: "inline", label: "Inline menu" },
              { value: "compact", label: "Compact menu" },
            ],
          },
          defaultValue: "inline",
        },
        {
          type: "switch",
          label: "Enable transparent header",
          name: "enableTransparentHeader",
          defaultValue: false,
          helpText: "Header is transparent in home page only.",
        },
        {
          type: "image",
          name: "logoData",
          label: "Logo",
          defaultValue: {
            id: "gid://shopify/MediaImage/34144817938616",
            altText: "Logo",
            url: "https://cdn.shopify.com/s/files/1/0838/0052/3057/files/fpo-logo-k-600x200.svg",
            width: 320,
            height: 116,
          },
        },
        {
          type: "image",
          name: "transparentLogoData",
          label: "Logo on transparent header",
          defaultValue: {
            id: "gid://shopify/MediaImage/34144817938616",
            altText: "Logo",
            url: "https://cdn.shopify.com/s/files/1/0838/0052/3057/files/fpo-logo-w-600x200.svg",
            width: 320,
            height: 116,
          },
          condition: (data) => data.enableTransparentHeader === true,
        },
        {
          type: "range",
          name: "logoWidth",
          label: "Logo width",
          configs: {
            min: 50,
            max: 500,
            step: 1,
            unit: "px",
          },
          defaultValue: 150,
        },
        {
          type: "heading",
          label: "Menu",
        },
        {
          type: "select",
          name: "openMenuBy",
          label: "Open menu by",
          configs: {
            options: [
              { value: "hover", label: "Mouse hover" },
              { value: "click", label: "Mouse click" },
            ],
          },
          defaultValue: "click",
        },
      ],
    },
    {
      group: "Colors",
      inputs: [
        {
          type: "heading",
          label: "Custom palette (used with the Custom visual system preset)",
        },
        {
          type: "heading",
          label: "General",
        },
        {
          type: "color",
          label: "Background",
          name: "colorBackground",
          defaultValue: "#FFFFFF",
        },
        {
          type: "color",
          label: "Text",
          name: "colorText",
          defaultValue: "#343231",
        },
        {
          type: "color",
          label: "Text (subtle)",
          name: "colorTextSubtle",
          defaultValue: "#524B46",
        },
        {
          type: "color",
          label: "Text (light UI)",
          name: "colorTextLight",
          defaultValue: "#979797",
        },
        {
          type: "color",
          label: "Text (inverse)",
          name: "colorTextInverse",
          defaultValue: "#FEF4EB",
        },
        {
          type: "color",
          label: "Background (subtle UI)",
          name: "colorBackgroundSubtle",
          defaultValue: "#EDEDED",
        },
        {
          type: "color",
          label: "Background (subtle 2)",
          name: "colorBackgroundSubtle2",
          defaultValue: "#DFDFDF",
        },
        {
          type: "color",
          label: "Borders",
          name: "colorLine",
          defaultValue: "#9D9D9D",
        },
        {
          type: "color",
          label: "Borders (subtle)",
          name: "colorLineSubtle",
          defaultValue: "#D8D8D8",
        },
        {
          type: "heading",
          label: "Announcement bar",
        },
        {
          type: "color",
          label: "Announcement text",
          name: "topbarTextColor",
          defaultValue: "#EDEDED",
        },
        {
          type: "color",
          label: "Announcement background",
          name: "topbarBgColor",
          defaultValue: "#565656",
        },
        {
          type: "heading",
          label: "Header",
        },
        {
          type: "color",
          label: "Header background",
          name: "headerBgColor",
          defaultValue: "#FFFFFF",
        },
        {
          type: "color",
          label: "Header background hover",
          name: "headerBgColorHover",
          defaultValue: "#DFDFDF",
        },
        {
          type: "color",
          label: "Header text",
          name: "headerText",
          defaultValue: "#343231",
        },
        {
          type: "color",
          label: "Transparent header text",
          name: "transparentHeaderText",
          defaultValue: "#FEF4EB",
        },
        {
          type: "heading",
          label: "Footer",
        },
        {
          type: "color",
          label: "Footer background",
          name: "footerBgColor",
          defaultValue: "#1B1B19",
        },
        {
          type: "color",
          label: "Footer text",
          name: "footerText",
          defaultValue: "#EDEDED",
        },
        {
          type: "heading",
          label: "Button (primary)",
        },
        {
          type: "color",
          label: "Background color",
          name: "buttonPrimaryBg",
          defaultValue: "#4D4946",
        },
        {
          type: "color",
          label: "Text color",
          name: "buttonPrimaryColor",
          defaultValue: "#F1EEEA",
        },
        {
          type: "color",
          label: "Background color (hover)",
          name: "buttonPrimaryBgHover",
          defaultValue: "#6D6966",
        },
        {
          type: "color",
          label: "Text color (hover)",
          name: "buttonPrimaryColorHover",
          defaultValue: "#F1EEEA",
        },
        {
          type: "heading",
          label: "Button (secondary)",
        },
        {
          type: "color",
          label: "Background color",
          name: "buttonSecondaryBg",
          defaultValue: "#F0EFED",
        },
        {
          type: "color",
          label: "Text color",
          name: "buttonSecondaryColor",
          defaultValue: "#24211E",
        },
        {
          type: "color",
          label: "Background color (hover)",
          name: "buttonSecondaryBgHover",
          defaultValue: "#E9E7E4",
        },
        {
          type: "color",
          label: "Text color (hover)",
          name: "buttonSecondaryColorHover",
          defaultValue: "#24211E",
        },
        {
          type: "heading",
          label: "Button (Featured Products navigation)",
        },
        {
          type: "color",
          label: "Background color",
          name: "buttonFeaturedProductsNavBg",
          defaultValue: "#EDEAE6",
        },
        {
          type: "color",
          label: "Icon color",
          name: "buttonFeaturedProductsNavColor",
          defaultValue: "#524B46",
        },
        {
          type: "color",
          label: "Background color (hover)",
          name: "buttonFeaturedProductsNavBgHover",
          defaultValue: "#D8D2CB",
        },
        {
          type: "color",
          label: "Icon color (hover)",
          name: "buttonFeaturedProductsNavColorHover",
          defaultValue: "#524B46",
        },
        {
          type: "heading",
          label: "Button (outline)",
        },
        {
          type: "color",
          label: "Text color",
          name: "buttonOutlineText",
          defaultValue: "#343231",
        },
        {
          type: "color",
          label: "Background color",
          name: "buttonOutlineBackground",
          defaultValue: "#FFFFFF",
        },
        {
          type: "color",
          label: "Border color",
          name: "buttonOutlineBorder",
          defaultValue: "#B1B0AF",
        },
        {
          type: "color",
          label: "Text color (hover)",
          name: "buttonOutlineTextHover",
          defaultValue: "#524B46",
        },
        {
          type: "color",
          label: "Background color (hover)",
          name: "buttonOutlineBackgroundHover",
          defaultValue: "#E9E7E4",
        },
        {
          type: "color",
          label: "Border color (hover)",
          name: "buttonOutlineBorderHover",
          defaultValue: "#B0ACA9",
        },
        {
          type: "heading",
          label: "Badges / labels / tags",
        },
        {
          type: "color",
          label: "Discounts",
          name: "saleBadgeColor",
          defaultValue: "#573B3B",
        },
        {
          type: "color",
          label: "New",
          name: "newBadgeColor",
          defaultValue: "#EBE8E5",
        },
        {
          type: "color",
          label: "Best seller / Hot",
          name: "bestSellerBadgeColor",
          defaultValue: "#3B3B3B",
        },
        {
          type: "color",
          label: "Sold out / unavailable",
          name: "soldOutBadgeColor",
          defaultValue: "#DFDFDF",
        },
        {
          type: "color",
          label: "Bundle",
          name: "bundleBadgeColor",
          defaultValue: "#3B3B3B",
        },
        {
          type: "heading",
          label: "Others",
        },
        {
          type: "color",
          label: "Compare price text",
          name: "comparePriceTextColor",
          defaultValue: "#999999",
        },
        {
          type: "color",
          label: "Star rating",
          name: "starRatingColor",
          defaultValue: "#343231",
        },
      ],
    },
    {
      group: "Typography",
      inputs: [
        {
          type: "heading",
          label: "Headings",
        },
        {
          type: "select",
          label: "Letter spacing",
          name: "headingBaseSpacing",
          configs: {
            options: [
              { label: "-75", value: "-0.075em" },
              { label: "-50", value: "-0.05em" },
              { label: "-30", value: "-0.03em" },
              { label: "-25", value: "-0.025em" },
              { label: "-12.5", value: "-0.0125em" },
              { label: "0", value: "0em" },
              { label: "10", value: "0.01em" },
              { label: "25", value: "0.025em" },
              { label: "50", value: "0.05em" },
              { label: "75", value: "0.075em" },
              { label: "100", value: "0.1em" },
              { label: "150", value: "0.15em" },
              { label: "200", value: "0.2em" },
              { label: "250", value: "0.25em" },
            ],
          },
          defaultValue: "-0.03em",
        },
        {
          type: "range",
          label: "Font size",
          name: "h1BaseSize",
          configs: {
            min: 48,
            max: 92,
            step: 1,
            unit: "px",
          },
          defaultValue: 64,
        },
        {
          type: "range",
          label: "Line height",
          name: "headingBaseLineHeight",
          configs: {
            min: 0.8,
            max: 2,
            step: 0.1,
          },
          defaultValue: 1.1,
        },
        {
          type: "heading",
          label: "Body text",
        },
        {
          type: "select",
          label: "Letter spacing",
          name: "bodyBaseSpacing",
          configs: {
            options: [
              { label: "-75", value: "-0.075em" },
              { label: "-50", value: "-0.05em" },
              { label: "-25", value: "-0.025em" },
              { label: "0", value: "0em" },
              { label: "25", value: "0.025em" },
              { label: "50", value: "0.05em" },
              { label: "75", value: "0.075em" },
              { label: "100", value: "0.1em" },
              { label: "150", value: "0.15em" },
              { label: "200", value: "0.2em" },
              { label: "250", value: "0.25em" },
            ],
          },
          defaultValue: "0.01em",
        },
        {
          type: "range",
          label: "Font size",
          name: "bodyBaseSize",
          configs: {
            min: 12,
            max: 48,
            step: 1,
            unit: "px",
          },
          defaultValue: 14,
        },
        {
          type: "range",
          label: "Line height",
          name: "bodyBaseLineHeight",
          configs: {
            min: 0.8,
            max: 2,
            step: 0.1,
          },
          defaultValue: 1.6,
        },
      ],
    },
    {
      group: "Radius",
      inputs: [
        {
          type: "range",
          label: "Extra small",
          name: "radiusXs",
          configs: {
            min: 0,
            max: 16,
            step: 1,
            unit: "px",
          },
          defaultValue: 4,
          helpText: "Dense utility elements such as tags and checkmarks.",
        },
        {
          type: "range",
          label: "Small",
          name: "radiusSm",
          configs: {
            min: 0,
            max: 24,
            step: 1,
            unit: "px",
          },
          defaultValue: 8,
          helpText: "Product cards, inputs, and buttons.",
        },
        {
          type: "range",
          label: "Medium",
          name: "radiusMd",
          configs: {
            min: 0,
            max: 32,
            step: 1,
            unit: "px",
          },
          defaultValue: 12,
          helpText: "Content cards, overlays, and drawer containers.",
        },
      ],
    },
    {
      group: "Product badges",
      inputs: [
        {
          type: "range",
          label: "Border radius",
          name: "badgeBorderRadius",
          configs: {
            min: 0,
            max: 10,
            step: 2,
            unit: "px",
          },
          defaultValue: 8,
        },
        {
          type: "select",
          label: "Text transform",
          name: "badgeTextTransform",
          configs: {
            options: [
              { value: "none", label: "None" },
              { value: "uppercase", label: "Uppercase" },
              { value: "lowercase", label: "Lowercase" },
              { value: "capitalize", label: "Capitalize" },
            ],
          },
          defaultValue: "uppercase",
        },
        {
          type: "text",
          label: "Best Seller / Hot text",
          name: "bestSellerBadgeText",
          defaultValue: "Best Seller",
          placeholder: "Best Seller",
        },
        {
          type: "text",
          label: "New text",
          name: "newBadgeText",
          defaultValue: "New Arrival",
          placeholder: "New Arrival",
        },
        {
          type: "range",
          label: "Days old",
          name: "newBadgeDaysOld",
          configs: {
            min: 0,
            max: 365,
            step: 1,
          },
          defaultValue: 30,
          helpText:
            "The <strong>New</strong> badge will be shown if the product is published within the last days.",
        },
        {
          type: "text",
          label: "Sold out text",
          name: "soldOutBadgeText",
          defaultValue: "Sold out",
          placeholder: "Sold out",
        },
        {
          type: "text",
          label: "Bundle text",
          name: "bundleBadgeText",
          defaultValue: "Bundle",
          placeholder: "Bundle",
        },
        {
          type: "textarea",
          label: "Sale badge text",
          name: "saleBadgeText",
          defaultValue: "[percentage]% Off",
          placeholder: "[percentage]% Off, Saved [amount], or Sale",
          helpText: [
            "<p class='mb-1'>- Use <strong>[percentage]</strong> to display the discount percentage.</p>",
            "<p class='mb-1'>- Use <strong>[amount]</strong> to display the discount amount.</p>",
            "<p>E.g. <strong>[percentage]% Off</strong>, <strong>Saved [amount]</strong>, or <strong>Sale</strong>.</p>",
          ].join(""),
        },
      ],
    },
    {
      group: "Product cards",
      inputs: [
        {
          type: "select",
          name: "pcardTabletRatingLayout",
          label: "Tablet rating layout",
          defaultValue: "stacked",
          configs: {
            options: [
              { value: "split", label: "Adaptive (same row from 896px)" },
              { value: "inline", label: "Same row as title" },
              { value: "stacked", label: "Above title" },
            ],
          },
        },
        {
          type: "switch",
          name: "pcardCompactShopOnHover",
          label: "Mobile / tablet shop icon on hover",
          defaultValue: true,
          helpText:
            "On touch screens the icon stays visible so shoppers can tap it.",
        },
        {
          type: "color",
          name: "pcardBackgroundColor",
          label: "Background color",
          defaultValue: "",
        },
        {
          type: "color",
          name: "pcardHoverBackgroundColor",
          label: "Hover background color",
          defaultValue: "#F1F1F1",
        },
        {
          type: "range",
          name: "pcardBorderRadius",
          label: "Border radius",
          configs: {
            min: 0,
            max: 40,
            step: 2,
            unit: "px",
          },
          defaultValue: 8,
        },
        {
          type: "range",
          name: "pcardHoverPadding",
          label: "Desktop hover padding",
          helpText:
            "Insets the image on desktop hover without resizing the card.",
          defaultValue: 20,
          configs: { min: 0, max: 40, step: 1, unit: "px" },
        },
        {
          type: "range",
          name: "pcardFontSize",
          label: "Product info text size",
          defaultValue: 14,
          configs: { min: 0, max: 24, step: 1, unit: "px" },
        },
        {
          type: "range",
          name: "pcardContentGap",
          label: "Product info spacing",
          defaultValue: 12,
          configs: { min: 0, max: 32, step: 1, unit: "px" },
        },
        {
          type: "range",
          name: "pcardImageContentGap",
          label: "Image to product info spacing",
          defaultValue: 20,
          configs: { min: 0, max: 40, step: 1, unit: "px" },
        },
        {
          type: "switch",
          name: "pcardImageZoom",
          label: "Zoom image on desktop hover",
          defaultValue: true,
        },
        {
          type: "range",
          name: "pcardHoverZoom",
          label: "Desktop hover zoom",
          defaultValue: 105,
          configs: { min: 100, max: 150, step: 1, unit: "%" },
          condition: (settings) => settings.pcardImageZoom !== false,
        },
        {
          type: "color",
          name: "pcardQuickShopHoverBackground",
          label: "Quick shop button hover background",
          defaultValue: "#F1EEEA",
        },
        {
          type: "color",
          name: "pcardQuickShopHoverText",
          label: "Quick shop button hover text",
          defaultValue: "#000000",
        },
        {
          type: "heading",
          label: "Image",
        },
        {
          type: "select",
          name: "pcardImageRatio",
          label: "Image aspect ratio",
          defaultValue: "1/1",
          configs: {
            options: [
              { value: "adapt", label: "Adapt to image" },
              { value: "1/1", label: "Square (1/1)" },
              { value: "3/4", label: "Portrait (3/4)" },
              { value: "4/3", label: "Landscape (4/3)" },
              { value: "16/9", label: "Widescreen (16/9)" },
            ],
          },
          helpText:
            'Learn more about image <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/aspect-ratio" target="_blank" rel="noopener noreferrer">aspect ratio</a> property.',
        },
        {
          type: "heading",
          label: "Content",
        },
        {
          type: "toggle-group",
          name: "pcardAlignment",
          label: "Content alignment",
          configs: {
            options: [
              { value: "left", label: "Left", icon: "align-start-vertical" },
              {
                value: "center",
                label: "Center",
                icon: "align-center-vertical",
              },
              { value: "right", label: "Right", icon: "align-end-vertical" },
            ],
          },
          defaultValue: "left",
        },
        {
          type: "switch",
          label: "Show vendor",
          name: "pcardShowVendor",
          defaultValue: false,
        },
        {
          type: "switch",
          label: "Show lowest price",
          name: "pcardShowLowestPrice",
          defaultValue: false,
        },
        {
          type: "switch",
          label: "Show combined price range",
          name: "pcardShowCombinedPriceRange",
          defaultValue: true,
          condition: (data) => data.pcardShowLowestPrice === true,
        },
        {
          type: "switch",
          label: "Show sale price",
          name: "pcardShowSalePrice",
          defaultValue: true,
          condition: (data) => data.pcardShowLowestPrice !== true,
        },
        {
          type: "switch",
          label: "Show product rating",
          name: "pcardShowRating",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show option values",
          name: "pcardShowOptionValues",
          defaultValue: true,
        },
        {
          type: "text",
          label: "Option to show",
          name: "pcardOptionToShow",
          defaultValue: "Color",
          placeholder: "Color",
          condition: (data) => data.pcardShowOptionValues === true,
        },
        {
          type: "range",
          label: "Max option values to show",
          name: "pcardMaxOptionValues",
          configs: {
            min: 2,
            max: 10,
          },
          defaultValue: 5,
          condition: (data) => data.pcardShowOptionValues === true,
        },
        {
          type: "heading",
          label: "Quick shop",
        },
        {
          type: "switch",
          label: "Enable quick shop",
          name: "pcardEnableQuickShop",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Enable customer wishlist",
          name: "pcardEnableWishlist",
          defaultValue: true,
        },
        {
          type: "toggle-group",
          name: "pcardWishlistAppearance",
          label: "Wishlist appearance",
          helpText:
            "Controls wishlist button styles and the header icon, plus labels and empty states on wishlist surfaces and the cart Save for later label.",
          configs: {
            options: [
              { value: "aspen", label: "Aspen" },
              { value: "themivo", label: "Themivo" },
            ],
          },
          defaultValue: "aspen",
        },
        {
          type: "switch",
          label: "Show wishlist icon in navbar",
          name: "pcardShowWishlistInNavbar",
          helpText: "Applies to both Aspen and Themivo wishlist appearance.",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show wishlist count in navbar",
          name: "pcardAspenShowWishlistCount",
          defaultValue: true,
          condition: (data) =>
            data.pcardShowWishlistInNavbar !== false &&
            data.pcardWishlistAppearance !== "themivo",
        },
        {
          type: "switch",
          label: "Show wishlist count in navbar",
          name: "pcardThemivoShowWishlistCount",
          defaultValue: true,
          condition: (data) =>
            data.pcardShowWishlistInNavbar !== false &&
            data.pcardWishlistAppearance === "themivo",
        },
        {
          type: "switch",
          label: "Show quick shop on hover",
          name: "pcardShowQuickShopOnHover",
          defaultValue: true,
          condition: (data) => data.pcardEnableQuickShop === true,
        },
        {
          type: "heading",
          label: "Badges",
        },
        {
          type: "toggle-group",
          name: "pcardBadgesPosition",
          label: "Badges position",
          configs: {
            options: [
              { value: "top-left", label: "Top left" },
              { value: "top-center", label: "Top center" },
              { value: "top-right", label: "Top right" },
            ],
          },
          defaultValue: "top-left",
        },
        {
          type: "switch",
          label: "Show sale badges",
          name: "pcardShowSaleBadges",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show Hot / Best Seller badges",
          name: "pcardShowBestSellerBadges",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show New badges",
          name: "pcardShowNewBadges",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show Out of stock badges",
          name: "pcardShowOutOfStockBadges",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show Bundle badges",
          name: "pcardShowBundleBadge",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show badges on mobile",
          name: "pcardShowBadgesOnMobile",
          defaultValue: false,
        },
      ],
    },
    {
      group: "Cart",
      inputs: [
        {
          type: "text",
          label: "Cart title empty state",
          name: "cartTitleEmpty",
          defaultValue:
            "Looks like you haven't added anything yet, let's get you started!",
        },
        {
          type: "text",
          label: "Button tittle start shopping",
          name: "buttonStartShopping",
          defaultValue: "Start Shopping",
        },
        {
          type: "switch",
          label: "Enable cart best sellers",
          name: "enableCartBestSellers",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Enable free shipping",
          name: "enableFreeShipping",
          defaultValue: true,
        },
        {
          type: "text",
          label: "Total amount sufficient for free shipping",
          name: "freeShippingThreshold",
          defaultValue: "50",
          placeholder: "Only numeric values can be entered.",
        },
        {
          type: "heading",
          label: "Cart summary info",
        },
        {
          type: "switch",
          label: "Enable cart note",
          name: "enableCartNote",
          defaultValue: true,
        },
        {
          type: "text",
          label: "Cart note button text",
          name: "cartNoteButtonText",
          defaultValue: "Add a note",
          placeholder: "Add a note",
          condition: (theme) => theme.enableCartNote === true,
        },
        {
          type: "color",
          label: "Order note card background",
          name: "cartNoteCardBackground",
          defaultValue: "#F3F3F3",
        },
        {
          type: "switch",
          label: "Enable discount code",
          name: "enableDiscountCode",
          defaultValue: true,
        },
        {
          type: "color",
          label: "Applied code tag background",
          name: "cartTagBackgroundColor",
          defaultValue: "#EBE8E5",
        },
        {
          type: "text",
          label: "Discount code button text",
          name: "discountCodeButtonText",
          defaultValue: "Discount code",
          placeholder: "Discount code",
          condition: (theme) => theme.enableDiscountCode === true,
        },
        {
          type: "switch",
          label: "Enable gift card",
          name: "enableGiftCard",
          defaultValue: true,
        },
        {
          type: "text",
          label: "Gift card button text",
          name: "giftCardButtonText",
          defaultValue: "Giftcard",
          placeholder: "Gift card",
          condition: (theme) => theme.enableGiftCard === true,
        },
        {
          type: "text",
          label: "Checkout button text",
          name: "checkoutButtonText",
          defaultValue: "Continue to Checkout",
          placeholder: "Continue to Checkout",
        },
      ],
    },
    {
      group: "Loyalty",
      inputs: [
        {
          type: "switch",
          label: "Show loyalty points hint",
          name: "enableLoyaltyHint",
          defaultValue: false,
          helpText:
            "Shows an estimated points earn message on product and cart. The hint also appears automatically when LoyaltyLion is configured, and then shows the live balance instead of an estimate. See docs/integrations.md.",
        },
        {
          type: "range",
          label: "Points per currency unit",
          name: "loyaltyPointsPerCurrency",
          defaultValue: 1,
          configs: {
            min: 1,
            max: 20,
            step: 1,
          },
          helpText:
            "Example: 1 = 1 point per $1 of product price or cart subtotal. Ignored when LoyaltyLion is connected, because earning rules come from the LoyaltyLion admin.",
        },
        {
          type: "text",
          label: "Program name",
          name: "loyaltyProgramName",
          defaultValue: "Rewards",
        },
        {
          type: "url",
          label: "Learn more URL",
          name: "loyaltyLearnMoreUrl",
        },
      ],
    },
    {
      group: "Quick shop",
      inputs: [
        {
          type: "heading",
          label: "Product Media",
        },
        {
          type: "switch",
          label: "Show badges on product media",
          name: "showBadgesOnProductMedia",
          defaultValue: true,
          helpText:
            "Display sale, new, and best seller badges on product images",
        },
        {
          type: "switch",
          label: "Enable zoom",
          name: "enableZoom",
          defaultValue: true,
        },
        {
          type: "heading",
          label: "Quick Shop",
        },
        {
          type: "text",
          label: "Quick shop button text",
          name: "quickShopButtonTextOpen",
          defaultValue: "Select options",
        },
        {
          type: "text",
          label: "Add to bag text",
          name: "addToCartText",
          defaultValue: "Add to bag",
          placeholder: "Add to bag",
        },
        {
          type: "text",
          label: "Sold out text",
          name: "soldOutText",
          defaultValue: "Sold out",
          placeholder: "Sold out",
        },
        {
          type: "switch",
          label: "Show back-in-stock form",
          name: "enableQuickShopBackInStock",
          defaultValue: true,
          helpText:
            "Appears in quick shop when the selected variant is sold out and Klaviyo is configured.",
        },
        {
          type: "switch",
          label: "Show compare at price",
          name: "showCompareAtPrice",
          defaultValue: true,
        },
        {
          type: "heading",
          label: "Navigation",
        },
        {
          type: "select",
          label: "Arrows color",
          name: "quickShopArrowsColor",
          configs: {
            options: [
              { value: "primary", label: "Primary" },
              { value: "secondary", label: "Secondary" },
            ],
          },
          defaultValue: "primary",
        },
        {
          type: "toggle-group",
          label: "Arrows shape",
          name: "quickShopArrowsShape",
          configs: {
            options: [
              { value: "rounded-sm", label: "Rounded", icon: "squircle" },
              { value: "circle", label: "Circle", icon: "circle" },
              { value: "square", label: "Square", icon: "square" },
            ],
          },
          defaultValue: "circle",
        },
      ],
    },
    {
      group: "Animations and effects",
      inputs: [
        {
          type: "switch",
          label: "Enable view transition",
          name: "enableViewTransition",
          defaultValue: true,
          helpText:
            'Learn more about how <a href="https://developer.mozilla.org/en-US/docs/Web/API/View_Transitions_API" target="_blank" rel="noreferrer">View Transitions API</a> work.',
        },
        {
          type: "switch",
          label: "Reveal elements on scroll",
          name: "revealElementsOnScroll",
          defaultValue: true,
        },
      ],
    },
    {
      group: "Search",
      inputs: [
        {
          type: "image",
          name: "searchEditorialImage",
          label: "Editorial image",
          helpText:
            "Displayed below search results. Leave empty to hide the editorial banner.",
        },
        {
          type: "text",
          name: "searchEditorialHeading",
          label: "Editorial heading",
          defaultValue: "Decorate for holidays and beyond",
        },
        {
          type: "text",
          name: "searchEditorialLinkText",
          label: "Editorial link text",
          defaultValue: "Explore now",
        },
        {
          type: "url",
          name: "searchEditorialLink",
          label: "Editorial link",
          defaultValue: "/collections",
        },
      ],
    },
    {
      group: "Collection",
      inputs: [
        {
          type: "image",
          name: "collectionEditorialImage",
          label: "Promo image",
          helpText:
            "Shown below collection products on tablet and desktop. Falls back to the search editorial image if empty. Hidden on mobile.",
        },
        {
          type: "text",
          name: "collectionEditorialHeading",
          label: "Promo heading",
          defaultValue: "Decorate for holidays and beyond",
        },
        {
          type: "text",
          name: "collectionEditorialLinkText",
          label: "Promo link text",
          defaultValue: "Explore now",
        },
        {
          type: "url",
          name: "collectionEditorialLink",
          label: "Promo link",
          defaultValue: "/collections",
        },
      ],
    },
    {
      group: "Footer",
      inputs: [
        {
          type: "heading",
          label: "Layout",
        },
        {
          type: "range",
          name: "footerPaddingMobile",
          label: "Horizontal padding (mobile)",
          configs: { min: 0, max: 64, step: 2, unit: "px" },
          defaultValue: 20,
        },
        {
          type: "range",
          name: "footerPaddingTablet",
          label: "Horizontal padding (tablet)",
          configs: { min: 0, max: 96, step: 2, unit: "px" },
          defaultValue: 32,
        },
        {
          type: "range",
          name: "footerPaddingDesktop",
          label: "Horizontal padding (desktop)",
          configs: { min: 0, max: 120, step: 2, unit: "px" },
          defaultValue: 40,
        },
        {
          type: "range",
          name: "footerSectionSpacing",
          label: "Section spacing",
          configs: { min: 24, max: 120, step: 4, unit: "px" },
          defaultValue: 56,
        },
        {
          type: "range",
          name: "footerColumnGap",
          label: "Column gap",
          configs: { min: 16, max: 120, step: 4, unit: "px" },
          defaultValue: 80,
        },
        {
          type: "range",
          name: "footerBrandColumnWidth",
          label: "Brand column width",
          configs: { min: 280, max: 600, step: 10, unit: "px" },
          defaultValue: 460,
        },
        {
          type: "range",
          name: "footerNewsletterWidth",
          label: "Newsletter width",
          configs: { min: 280, max: 600, step: 10, unit: "px" },
          defaultValue: 400,
        },
        {
          type: "range",
          name: "footerNewsletterHeight",
          label: "Newsletter field height",
          configs: { min: 44, max: 72, step: 2, unit: "px" },
          defaultValue: 54,
        },
        {
          type: "select",
          name: "footerMenuColumns",
          label: "Menu columns",
          configs: {
            options: [
              { value: "2", label: "2 columns" },
              { value: "3", label: "3 columns" },
              { value: "4", label: "4 columns" },
            ],
          },
          defaultValue: "4",
        },
        {
          type: "heading",
          label: "Appearance",
        },
        {
          type: "range",
          name: "footerFontSize",
          label: "Text size",
          configs: { min: 12, max: 22, step: 1, unit: "px" },
          defaultValue: 14,
        },
        {
          type: "range",
          name: "footerLineHeight",
          label: "Text line height",
          configs: { min: 1, max: 2, step: 0.05 },
          defaultValue: 1.55,
        },
        {
          type: "color",
          name: "footerDividerColor",
          label: "Divider color (mobile/tablet)",
          defaultValue: "#3E3E3E",
        },
        {
          type: "color",
          name: "footerDividerColorDesktop",
          label: "Divider color (desktop)",
          defaultValue: "",
        },
        {
          type: "color",
          name: "footerInputBackground",
          label: "Input background (mobile/tablet)",
          defaultValue: "#FFFFFF",
        },
        {
          type: "color",
          name: "footerInputBackgroundDesktop",
          label: "Input background (desktop)",
          defaultValue: "",
        },
        {
          type: "color",
          name: "footerInputTextColor",
          label: "Input text (mobile/tablet)",
          defaultValue: "#343231",
        },
        {
          type: "color",
          name: "footerInputTextColorDesktop",
          label: "Input text (desktop)",
          defaultValue: "",
        },
        {
          type: "color",
          name: "footerInputBorderColor",
          label: "Input border",
          defaultValue: "#9D9D9D",
        },
        {
          type: "color",
          name: "footerInputPlaceholderColor",
          label: "Input placeholder",
          defaultValue: "#918379",
        },
        {
          type: "color",
          name: "footerNewsletterButtonBackground",
          label: "Newsletter button background (mobile/tablet)",
          defaultValue: "",
        },
        {
          type: "color",
          name: "footerNewsletterButtonTextColor",
          label: "Newsletter button text (mobile/tablet)",
          defaultValue: "",
        },
        {
          type: "color",
          name: "footerNewsletterButtonBackgroundDesktop",
          label: "Newsletter button background (desktop)",
          defaultValue: "",
        },
        {
          type: "color",
          name: "footerNewsletterButtonTextColorDesktop",
          label: "Newsletter button text (desktop)",
          defaultValue: "",
        },
        {
          type: "color",
          name: "footerNewsletterButtonBackgroundHover",
          label: "Newsletter button hover background",
          defaultValue: "",
        },
        {
          type: "color",
          name: "footerNewsletterButtonTextColorHover",
          label: "Newsletter button hover text",
          defaultValue: "",
        },
        {
          type: "range",
          name: "footerSocialIconSize",
          label: "Social icon size",
          configs: { min: 14, max: 40, step: 1, unit: "px" },
          defaultValue: 20,
        },
        {
          type: "heading",
          label: "Brand",
        },
        {
          type: "image",
          name: "footerLogoData",
          label: "Logo",
          defaultValue: "",
        },
        {
          type: "range",
          name: "footerLogoWidth",
          label: "Logo width",
          configs: {
            min: 20,
            max: 500,
            step: 1,
            unit: "px",
          },
          defaultValue: 300,
        },
        {
          type: "richtext",
          name: "bio",
          label: "Store bio",
          defaultValue:
            "<p>Modern furniture designed for living. Built for longevity, crafted with care.</p>",
        },
        {
          type: "heading",
          label: "Business hours",
        },
        {
          type: "text",
          name: "businessHoursTitle",
          label: "Title",
          defaultValue: "BUSINESS HOURS",
        },
        {
          type: "text",
          name: "businessHoursWeekdays",
          label: "Weekday hours",
          defaultValue: "Monday to Friday, 9:00 AM – 6:00 PM",
        },
        {
          type: "text",
          name: "businessHoursWeekend",
          label: "Weekend hours",
          defaultValue: "Saturday to Sunday, 10:00 AM – 2:00 PM",
        },
        {
          type: "heading",
          label: "Social links",
        },
        {
          type: "url",
          name: "socialInstagram",
          label: "Instagram",
          defaultValue: "https://www.instagram.com/",
        },
        {
          type: "url",
          name: "socialX",
          label: "X (formerly Twitter)",
          defaultValue: "https://x.com/i/communities/1636383560197373952",
        },
        {
          type: "url",
          name: "socialLinkedIn",
          label: "LinkedIn",
          defaultValue: "https://www.linkedin.com/company/weaverseio",
        },
        {
          type: "url",
          name: "socialFacebook",
          label: "Facebook",
          defaultValue: "https://www.facebook.com/weaverse",
        },
        {
          type: "heading",
          label: "Store information",
        },
        {
          type: "text",
          name: "addressTitle",
          label: "Title",
          defaultValue: "CONTACT",
          placeholder: "Contact",
        },
        {
          type: "textarea",
          name: "storeAddress",
          label: "Address",
          defaultValue:
            "123 Main Street, Suite 200\nLos Angeles, CA, USA, 90015",
          placeholder:
            "123 Main Street, Suite 200\nLos Angeles, CA, USA, 90015",
        },
        {
          type: "text",
          name: "storeEmail",
          label: "Email",
          defaultValue: "hello@aspen.com",
          placeholder: "hello@aspen.com",
        },
        {
          type: "text",
          name: "storePhone",
          label: "Phone",
          defaultValue: "+1 (555) 123-4567",
          placeholder: "+1 (555) 123-4567",
        },
        {
          type: "heading",
          label: "Newsletter",
        },
        {
          type: "text",
          name: "newsletterTitle",
          label: "Title",
          defaultValue: "STAY IN TOUCH",
          placeholder: "Stay in touch",
        },
        {
          type: "text",
          name: "newsletterDescription",
          label: "Description",
          defaultValue: "News and inspiration in your inbox, every week.",
        },
        {
          type: "text",
          name: "newsletterPlaceholder",
          label: "Input placeholder",
          defaultValue: "Enter your email",
          placeholder: "Enter your email",
        },
        {
          type: "text",
          name: "newsletterButtonText",
          label: "Button text",
          defaultValue: "SEND",
          placeholder: "SEND",
        },
        {
          type: "richtext",
          name: "copyright",
          label: "Copyright text",
          defaultValue:
            '<p>© 2026 Aspen Theme. <a href="https://www.shopify.com/?utm_campaign=poweredby&utm_medium=shopify&utm_source=onlinestore" target="_blank" rel="noopener noreferrer">Powered by Shopify</a></p>',
        },
        {
          type: "heading",
          label: "Payment methods",
        },
        {
          type: "switch",
          name: "showVisaIcon",
          label: "Show Visa",
          defaultValue: true,
          helpText:
            "Toggle payment method icons. If your store has payment methods configured in Shopify Admin, those will be displayed automatically. Maximum 5 icons will be displayed, with a '+N' indicator for remaining methods.",
        },
        {
          type: "switch",
          name: "showMastercardIcon",
          label: "Show Mastercard",
          defaultValue: true,
        },
        {
          type: "switch",
          name: "showAmexIcon",
          label: "Show American Express",
          defaultValue: true,
        },
        {
          type: "switch",
          name: "showPaypalIcon",
          label: "Show PayPal",
          defaultValue: true,
        },
        {
          type: "switch",
          name: "showDiscoverIcon",
          label: "Show Discover",
          defaultValue: false,
        },
        {
          type: "switch",
          name: "showDinersIcon",
          label: "Show Diners Club",
          defaultValue: true,
        },
        {
          type: "switch",
          name: "showJcbIcon",
          label: "Show JCB",
          defaultValue: false,
        },
        {
          type: "switch",
          name: "showUnionpayIcon",
          label: "Show UnionPay",
          defaultValue: false,
        },
        {
          type: "switch",
          name: "showApplePayIcon",
          label: "Show Apple Pay",
          defaultValue: false,
        },
        {
          type: "switch",
          name: "showGooglePayIcon",
          label: "Show Google Pay",
          defaultValue: false,
        },
      ],
    },
  ],
};

export function getThemeSchema({
  availableLocales,
  defaultLocale,
  selectedLocale,
}: StoreLocalization): WeaverseThemeSchema {
  const localizedNavigation =
    navigationLocales[
      selectedLocale.language as keyof typeof navigationLocales
    ];
  return {
    ...themeSchema,
    i18n: {
      ...(themeSchema.i18n ?? {
        urlStructure: "url-path" as const,
        defaultLocale,
        shopLocales: availableLocales,
      }),
      defaultLocale,
      shopLocales: availableLocales,
      staticContent: {
        ...enUS,
        ...localizedNavigation,
        accessibility: {
          ...enUS.accessibility,
          ...localizedNavigation?.accessibility,
        },
      },
    },
  };
}
