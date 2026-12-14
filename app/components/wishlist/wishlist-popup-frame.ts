// Figma defines separate maximum widths for the mobile, tablet and desktop popup.
export const WISHLIST_POPUP_FRAME_CLASS =
  "fixed top-1/2 left-[calc((100%-var(--quick-view-locked-gap,0px))/2)] z-(--z-storefront-dialog) h-[calc(100dvh-var(--spacing)*10)] max-h-[60rem] w-[calc(100%-var(--quick-view-locked-gap,0px)-var(--spacing)*10)] max-w-[21.875rem] -translate-x-1/2 -translate-y-1/2 md:max-h-[61.25rem] md:max-w-[47rem] lg:max-h-[62rem] lg:max-w-5xl";

export const WISHLIST_POPUP_SURFACE_CLASS =
  "relative flex h-full min-h-0 w-full flex-col gap-6 overflow-hidden rounded-(--radius-md) bg-background p-4 text-body md:p-6 lg:p-8 lg:pb-4";
