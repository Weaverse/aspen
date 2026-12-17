import type { CSSProperties } from "react";
import { MEDIA_FROM_TABLET } from "~/utils/breakpoints";

export const wishlistSectionHeading =
  "font-heading text-[1.625rem] leading-[1.1] tracking-[-0.02em]";
export const wishlistControlHeight = "min-h-(--wishlist-control-size)";
export const wishlistButtonHeight = "h-(--wishlist-control-size)";
export const wishlistControl = `${wishlistControlHeight} ${wishlistButtonHeight} py-0 uppercase`;
export const wishlistMobileOptionsWidth = "max-md:w-(--wishlist-control-size)";

// These action labels stay at 14px even when the merchant changes body size.
export const wishlistActionSize = "text-(length:--wishlist-action-size)";
export const wishlistActionText = `${wishlistActionSize} leading-(--text-sm--line-height)`;
export const wishlistTextOpticalSize = "[font-variation-settings:'opsz'_14]";
export const wishlistBodyActionText = `text-body ${wishlistTextOpticalSize}`;
export const wishlistPageItems = "grid gap-x-4 gap-y-6";
export const wishlistPageColumns = {
  grid: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
  list: "grid-cols-1 lg:grid-cols-2",
};
export const wishlistIconControl =
  "inline-flex size-6 shrink-0 items-center justify-center rounded-(--radius-xs) hover:bg-(--btn-secondary-bg-hover) focus-visible:outline-2";

// Keep the image request in pixels and the grid tracks relative to the root font.
const mobileThumb = 142;
const tabletThumb = 168;
export const wishlistDrawerImageSize = `${mobileThumb}px`;
export const wishlistListImageSizes = `${MEDIA_FROM_TABLET} ${tabletThumb}px, ${wishlistDrawerImageSize}`;
export const wishlistListStyle = {
  "--wishlist-thumb-mobile": `${mobileThumb / 16}rem`,
  "--wishlist-thumb-tablet": `${tabletThumb / 16}rem`,
} as CSSProperties;
export const wishlistListRow =
  "grid grid-cols-[min(var(--wishlist-thumb-mobile),45%)_minmax(0,1fr)] items-center gap-x-6 gap-y-4 px-px";
