import { PRIMARY_ACTION_DESKTOP_HOVER } from "~/components/button";
import { PackageIcon, XIcon } from "@phosphor-icons/react";
import * as Dialog from "@radix-ui/react-dialog";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { AnimatePresence } from "framer-motion";
import type { ComponentProps } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { useCartStore } from "~/components/cart/store";
import Link from "~/components/link";
import { LoyaltyPointsHint } from "~/components/loyalty/loyalty-points-hint";
import { AddToCartButton } from "~/components/product/add-to-cart-button";
import { BackInStockForm } from "~/components/product/back-in-stock-form";
import { ProductBadges } from "~/components/product/badges";
import { ProductCardRating } from "~/components/product/product-card-rating";
import {
  getAdjacentAndFirstAvailableVariants,
  getProductOptions,
  mapSelectedProductOptionToObject,
  ProductProvider,
} from "~/components/product/product-form";
import { ProductMedia } from "~/components/product/product-media";
import { Quantity } from "~/components/product/quantity";
import { QuickShopVariants } from "~/components/product/quick-shop-variants";
import { ShopPayButton } from "~/components/product/shop-pay-button";
import { ProgressBar } from "~/components/progress-bar";
import { ScrollArea } from "~/components/scroll-area";
import { Skeleton } from "~/components/skeleton";
import { SellingPlanSelector } from "~/components/subscriptions/selling-plan-selector";
import { ProductWishlistButton } from "~/components/wishlist/product-wishlist-button";
import { useProductWishlist } from "~/components/wishlist/use-product-wishlist";
import type { ProductVariantFragment } from "~/graphql/storefront-types";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import { useProductQuantity } from "~/hooks/use-product-quantity";
import { useQuickViewScrollbar } from "~/hooks/use-quick-view-scrollbar";
import { useTranslatedThemeSettings } from "~/hooks/use-translated-theme-settings";
import type { ProductData } from "~/routes/($locale).api.product";
import { QuickShopFade } from "./quick-shop-fade";
import {
  QUICK_SHOP_DESKTOP_FRAME_CLASS,
  QUICK_SHOP_DESKTOP_SURFACE_CLASS,
  QUICK_SHOP_MOBILE_FRAME_CLASS,
  QUICK_SHOP_MOBILE_SURFACE_CLASS,
  QUICK_SHOP_OVERLAY_CLASS,
  useQuickShopMobile,
} from "./quick-shop-frame";
import { VariantPrices } from "./variant-prices";

const LOW_STOCK_THRESHOLD = 10;

function StockIndicator({
  quantityAvailable,
}: {
  quantityAvailable?: number | null;
}) {
  const { t } = useTranslation();
  if (
    typeof quantityAvailable !== "number" ||
    quantityAvailable <= 0 ||
    quantityAvailable > LOW_STOCK_THRESHOLD
  ) {
    return null;
  }

  const fillPercent = Math.max(
    8,
    Math.round((quantityAvailable / LOW_STOCK_THRESHOLD) * 100),
  );

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm">
        {t("product.lowStock", { count: quantityAvailable })}
      </span>
      <ProgressBar
        className="h-1 w-full"
        indicatorClassName="h-1"
        value={fillPercent}
      />
    </div>
  );
}

export function QuickShop(props: ComponentProps<typeof QuickShopContent>) {
  return props.data?.product ? (
    <ProductProvider product={props.data.product}>
      <QuickShopContent {...props} />
    </ProductProvider>
  ) : null;
}

function QuickShopContent({
  data,
  onCloseAll,
  layout = "mobile",
  cartOpenTiming = "submit",
}: {
  data: ProductData;
  showDescription?: boolean;
  setShowDescription?: (show: boolean) => void;
  onCloseAll?: () => void;
  layout?: "mobile" | "desktop";
  cartOpenTiming?: "submit" | "manual";
}) {
  const { t } = useTranslation();
  const themeSettings = useTranslatedThemeSettings();
  const { product } = data || {};
  const {
    showWishlist,
    wishlistOnImage,
    imagePosition,
    useAspenAppearance,
    wishlistBelowCart,
  } = useProductWishlist(undefined, "image");

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product?.selectedOrFirstAvailableVariant?.id || null,
  );

  const adjacentVariants = getAdjacentAndFirstAvailableVariants(product);
  const selectedVariant =
    adjacentVariants.find((variant) => variant.id === selectedVariantId) ||
    product?.selectedOrFirstAvailableVariant;

  const productOptions = getProductOptions({
    ...product,
    selectedOrFirstAvailableVariant: selectedVariant,
  });

  const [selectedSellingPlanId, setSelectedSellingPlanId] = useState<
    string | null
  >(null);
  const { quantity, setQuantity, maxQuantity, canPurchase, soldOut } =
    useProductQuantity(selectedVariant, selectedSellingPlanId);
  const {
    addToCartText,
    soldOutText,
    unavailableText,
    showCompareAtPrice,
    enableQuickShopBackInStock = true,
    showBadgesOnProductMedia,
    quickShopArrowsColor = "primary",
    quickShopArrowsShape = "circle",
  } = themeSettings;

  const { title } = product;
  const atcText = !soldOut
    ? addToCartText || t("themeSettings.addToCartText")
    : selectedVariant?.quantityAvailable === -1
      ? unavailableText
      : soldOutText;
  const isDesktop = layout === "desktop";
  const formWishlist = showWishlist && !wishlistOnImage && (
    <ProductWishlistButton
      productId={product.id}
      defaultVariantId={product.wishlistDefaultVariant?.id}
      variantId={selectedVariant?.id}
      productTitle={product.title}
      compact={!wishlistBelowCart}
      useAspenAppearance={wishlistBelowCart && useAspenAppearance}
    />
  );

  return (
    <div
      className={clsx(
        "gap-6 font-body",
        isDesktop
          ? "grid grid-cols-2 items-start lg:grid-cols-[minmax(0,1.48fr)_minmax(0,1fr)]"
          : "flex flex-col",
      )}
    >
      <div className="group/wishlist-host relative aspect-square w-full overflow-hidden rounded-xl bg-gray-100">
        <div className="[&_.swiper]:!h-full [&_.swiper-slide]:!h-full [&_.swiper-wrapper]:!h-full [&_img]:!h-full [&_img]:!w-full [&_img]:!rounded-xl [&_img]:!object-cover absolute inset-0">
          <ProductMedia
            mediaLayout="slider"
            media={product?.media.nodes}
            selectedVariant={selectedVariant}
            showThumbnails={false}
            showDots={isDesktop}
            imageAspectRatio="1/1"
            navigationStyle="sides"
            arrowsColor={quickShopArrowsColor}
            arrowsShape={quickShopArrowsShape}
            navigationVariant="quick-shop"
            showBadges={showBadgesOnProductMedia}
            badges={
              selectedVariant && (
                <ProductBadges
                  product={product}
                  selectedVariant={selectedVariant}
                />
              )
            }
          />
        </div>
        {wishlistOnImage && (
          <ProductWishlistButton
            productId={product.id}
            defaultVariantId={product.wishlistDefaultVariant?.id}
            variantId={selectedVariant?.id}
            productTitle={product.title}
            onImage
            useAspenAppearance={useAspenAppearance}
            className={clsx(
              "absolute z-20",
              imagePosition,
              useAspenAppearance && "max-md:right-9",
            )}
          />
        )}
      </div>

      <div
        className={clsx(
          "flex min-w-0 flex-col text-sm",
          isDesktop ? "gap-6 lg:gap-8" : "gap-6",
        )}
      >
        <div className="flex flex-col gap-4">
          <h4 className="break-words font-heading font-normal text-(--color-text) uppercase">
            {title}
          </h4>
          {selectedVariant && (
            <VariantPrices
              variant={selectedVariant}
              showCompareAtPrice={showCompareAtPrice}
              spacedCurrency
              compareAtFirst
              className="gap-3 font-heading font-normal text-2xl leading-none"
              compareAtPriceVariant="product"
            />
          )}
          <ProductCardRating
            ratingValue={product.reviewRating?.value}
            ratingCountValue={product.reviewRatingCount?.value}
            className={clsx(
              "gap-2.5",
              isDesktop ? "leading-6" : "leading-none",
            )}
            useDotDecimal
          />
        </div>

        <StockIndicator
          quantityAvailable={selectedVariant?.quantityAvailable}
        />

        <div
          className={clsx(
            "flex flex-col",
            isDesktop ? "gap-6 lg:gap-7" : "gap-6",
          )}
        >
          {productOptions && productOptions.length > 0 && (
            <QuickShopVariants
              productOptions={productOptions}
              onVariantChange={setSelectedVariantId}
              layout="buttons"
            />
          )}
          {selectedVariant && (
            <SellingPlanSelector
              variant={selectedVariant}
              selectedSellingPlanId={selectedSellingPlanId}
              onSellingPlanChange={setSelectedSellingPlanId}
              product={product}
            />
          )}
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <Quantity
              value={quantity}
              onChange={setQuantity}
              maxQuantity={maxQuantity}
              disabled={!canPurchase}
              className="min-w-24"
            />
            <AddToCartButton
              width="auto"
              containerClassName="min-w-fit flex-1"
              disabled={!canPurchase}
              onAdded={onCloseAll}
              cartOpenTiming={cartOpenTiming}
              lines={[
                {
                  merchandiseId: selectedVariant?.id,
                  quantity,
                  selectedVariant,
                  ...(selectedSellingPlanId && {
                    sellingPlanId: selectedSellingPlanId,
                  }),
                },
              ]}
              data-test="add-to-cart"
              variant="primary"
              className={`h-[54px] w-full rounded-lg uppercase ${PRIMARY_ACTION_DESKTOP_HOVER}`}
            >
              {atcText}
            </AddToCartButton>
            {formWishlist && !wishlistBelowCart && (
              <div className="empty:hidden">{formWishlist}</div>
            )}
          </div>
          {canPurchase && (
            <ShopPayButton
              variantIdsAndQuantities={[
                {
                  id: selectedVariant?.id,
                  quantity,
                },
              ]}
            />
          )}
          {wishlistBelowCart && formWishlist}
          {selectedVariant?.availableForSale && (
            <LoyaltyPointsHint
              amount={
                Number.parseFloat(selectedVariant.price?.amount || "0") *
                quantity
              }
            />
          )}
          <BackInStockForm
            variantId={selectedVariant?.id}
            availableForSale={!soldOut}
            enabled={enableQuickShopBackInStock}
          />
        </div>

        <div className="flex w-fit max-w-full items-center gap-2.5 rounded-lg bg-(--color-background) text-(--color-text-subtle) text-sm">
          <PackageIcon aria-hidden="true" className="size-5 shrink-0" />
          <span className="min-w-0">{t("product.estimatedDelivery")}</span>
        </div>

        <Link
          to={`/products/${product.handle}`}
          prefetch="intent"
          className="w-fit text-(--color-text-subtle) text-sm underline underline-offset-2"
        >
          {t("product.viewFullDetails")}
        </Link>
      </div>
    </div>
  );
}

export function QuickShopTrigger({
  productHandle,
  selectedOptions = [],
  showOnHover = true,
  iconOnly = false,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
  onCloseFocus,
}: {
  productHandle: string;
  selectedOptions?: ProductVariantFragment["selectedOptions"];
  showOnHover?: boolean;
  iconOnly?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
  onCloseFocus?: () => void;
}) {
  const { t } = useTranslation();
  const {
    quickShopButtonTextOpen,
    pcardQuickShopHoverBackground = "#F1EEEA",
    pcardQuickShopHoverText = "#000000",
    pcardCompactShopOnHover = true,
  } = useTranslatedThemeSettings();
  const triggerLabel = quickShopButtonTextOpen || t("product.selectOptions");
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  useQuickViewScrollbar(open);
  const setOpen = onOpenChange ?? setInternalOpen;
  const isMobile = useQuickShopMobile();
  const cartHandoff = useRef<"idle" | "closing" | "complete">("idle");

  useEffect(() => {
    if (open) {
      cartHandoff.current = "idle";
    }
  }, [open]);

  const [loadedPath, setLoadedPath] = useState<string | null>(null);
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const { load, data, state } = useFetcher<ProductData>();
  const requestProduct = useCallback(
    (path: string) => {
      setLoadedPath(path);
      setPendingPath(path);
      // Fetcher state may still be idle for a render after load() starts.
      // Keep the skeleton until the request settles, including on a retry.
      const finish = () =>
        setPendingPath((pending) => (pending === path ? null : pending));
      load(path).then(finish, finish);
    },
    [load],
  );
  const optionParams = new URLSearchParams(
    mapSelectedProductOptionToObject(selectedOptions),
  );
  optionParams.set("handle", productHandle);
  const apiPath = usePrefixPathWithLocale(
    `/api/product?${optionParams.toString()}`,
  );
  const productLoading =
    state === "loading" || pendingPath === apiPath || loadedPath !== apiPath;

  const closeAllDrawers = () => {
    setOpen(false);
  };

  const handleAdded = () => {
    cartHandoff.current = "closing";
    setOpen(false);
  };

  const handleCloseAutoFocus = (event: Event) => {
    if (cartHandoff.current !== "idle") {
      // The next dialog owns focus; do not restore it to the Quick Add trigger.
      event.preventDefault();
    } else if (onCloseFocus) {
      event.preventDefault();
      onCloseFocus();
    }
  };

  useEffect(() => {
    if (!open || state === "loading" || loadedPath === apiPath) {
      return;
    }

    requestProduct(apiPath);
  }, [apiPath, requestProduct, loadedPath, open, state]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      {!hideTrigger && (
        <Dialog.Trigger asChild>
          <button
            type="button"
            aria-label={triggerLabel}
            style={
              {
                "--pcard-button-hover-bg": pcardQuickShopHoverBackground,
                "--pcard-button-hover-text": pcardQuickShopHoverText,
              } as React.CSSProperties
            }
            className={clsx(
              "absolute right-3 bottom-3 z-10 flex size-12 items-center justify-center gap-2 rounded-xl bg-white p-3",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-body",
              pcardCompactShopOnHover &&
                "max-desktop:[@media(hover:hover)_and_(pointer:fine)]:pointer-events-none max-desktop:[@media(hover:hover)_and_(pointer:fine)]:opacity-0 max-desktop:group-hover/product-card:pointer-events-auto max-desktop:group-hover/product-card:opacity-100 max-desktop:group-focus-within/product-card:pointer-events-auto max-desktop:group-focus-within/product-card:opacity-100",
              !iconOnly &&
                "desktop:inset-x-[3.6556%] desktop:bottom-4 desktop:h-auto desktop:w-auto desktop:rounded-(--radius-sm) desktop:bg-(--btn-primary-bg) desktop:px-6 desktop:py-5 desktop:text-(--btn-primary-text)",
              !iconOnly &&
                "desktop:hover:bg-(--pcard-button-hover-bg) desktop:hover:text-(--pcard-button-hover-text)",
              showOnHover &&
                !iconOnly &&
                "desktop:[@media(hover:hover)_and_(pointer:fine)]:pointer-events-none desktop:[@media(hover:hover)_and_(pointer:fine)]:translate-y-2 desktop:[@media(hover:hover)_and_(pointer:fine)]:opacity-0 desktop:group-hover/product-card:pointer-events-auto desktop:group-hover/product-card:translate-y-0 desktop:group-hover/product-card:opacity-100 desktop:group-focus-within/product-card:pointer-events-auto desktop:group-focus-within/product-card:translate-y-0 desktop:group-focus-within/product-card:opacity-100",
              "transition-[opacity,transform,background-color,color] duration-300 desktop:font-body desktop:text-sm desktop:font-semibold desktop:leading-none desktop:tracking-[0.02em]",
            )}
          >
            {/* Shopping bag icon for mobile and tablet */}
            <svg
              className={clsx(
                "h-5 w-5 text-[#29231E]",
                !iconOnly && "desktop:hidden",
              )}
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
              />
            </svg>
            {/* Text for desktop */}
            {!iconOnly && (
              <span className="hidden uppercase desktop:inline">
                {triggerLabel}
              </span>
            )}
          </button>
        </Dialog.Trigger>
      )}
      <Dialog.Portal forceMount>
        <AnimatePresence
          onExitComplete={() => {
            if (cartHandoff.current === "closing" && !open) {
              useCartStore.getState().open();
              cartHandoff.current = "complete";
            }
          }}
        >
          {open && (
            <>
              <Dialog.Overlay forceMount>
                <QuickShopFade className={QUICK_SHOP_OVERLAY_CLASS} />
              </Dialog.Overlay>
              {/* Mount only the active dialog so hidden focus traps cannot dismiss it. */}
              {isMobile && (
                <Dialog.Content
                  forceMount
                  onCloseAutoFocus={handleCloseAutoFocus}
                  data-quick-view-dialog=""
                  className={clsx(
                    "fixed z-(--z-storefront-dialog)",
                    QUICK_SHOP_MOBILE_FRAME_CLASS,
                  )}
                  aria-describedby={undefined}
                >
                  <QuickShopFade className={QUICK_SHOP_MOBILE_SURFACE_CLASS}>
                    <div className="relative flex h-full flex-col">
                      <Dialog.Title asChild>
                        <span className="sr-only">
                          {t("product.quickShop")}
                        </span>
                      </Dialog.Title>
                      <button
                        type="button"
                        onClick={closeAllDrawers}
                        aria-label={t("product.closeQuickShop")}
                        className="absolute top-1 right-2 z-30 flex size-11 items-center justify-center"
                      >
                        <XIcon className="size-5" />
                      </button>

                      <ScrollArea rootClassName="min-h-0 flex-1" size="sm">
                        <div className="p-5">
                          {productLoading ? (
                            <QuickShopSkeleton />
                          ) : data ? (
                            <QuickShop
                              data={data as ProductData}
                              onCloseAll={handleAdded}
                              cartOpenTiming="manual"
                            />
                          ) : (
                            <QuickShopLoadError
                              onRetry={() => requestProduct(apiPath)}
                            />
                          )}
                        </div>
                      </ScrollArea>
                    </div>
                  </QuickShopFade>
                </Dialog.Content>
              )}

              {/* Tablet and desktop: centered modal */}
              {!isMobile && (
                <Dialog.Content
                  forceMount
                  onCloseAutoFocus={handleCloseAutoFocus}
                  data-quick-view-dialog=""
                  className={clsx(
                    "fixed z-(--z-storefront-dialog)",
                    QUICK_SHOP_DESKTOP_FRAME_CLASS,
                  )}
                  aria-describedby={undefined}
                >
                  <QuickShopFade className={QUICK_SHOP_DESKTOP_SURFACE_CLASS}>
                    <Dialog.Title asChild>
                      <span className="sr-only">{t("product.quickShop")}</span>
                    </Dialog.Title>
                    <button
                      type="button"
                      onClick={closeAllDrawers}
                      aria-label={t("product.closeQuickShop")}
                      className="absolute top-4 right-4 z-10 flex size-5 items-center justify-center"
                    >
                      <XIcon className="size-5" />
                    </button>
                    {productLoading ? (
                      <QuickShopDesktopSkeleton />
                    ) : data ? (
                      <QuickShop
                        data={data as ProductData}
                        onCloseAll={handleAdded}
                        cartOpenTiming="manual"
                        layout="desktop"
                      />
                    ) : (
                      <QuickShopLoadError
                        onRetry={() => requestProduct(apiPath)}
                      />
                    )}
                  </QuickShopFade>
                </Dialog.Content>
              )}
            </>
          )}
        </AnimatePresence>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function QuickShopSkeleton() {
  return (
    <div className="space-y-6">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl">
        <Skeleton className="h-full w-full" />
      </div>
      <div className="space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-6 w-1/3" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-5 w-1/4" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-12" />
            <Skeleton className="h-10 w-12" />
            <Skeleton className="h-10 w-12" />
          </div>
        </div>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-10 w-24" />
          </div>
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  );
}

function QuickShopDesktopSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-6 lg:grid-cols-[minmax(0,1.48fr)_minmax(0,1fr)]">
      <Skeleton className="aspect-square w-full" />
      <div className="space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-7 w-1/3" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-5 w-1/4" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-12" />
            <Skeleton className="h-10 w-12" />
            <Skeleton className="h-10 w-12" />
          </div>
        </div>
        <Skeleton className="h-[54px] w-full" />
      </div>
    </div>
  );
}

function QuickShopLoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-4 py-8 text-center">
      <p className="text-body-subtle">{t("product.loadError")}</p>
      <button
        type="button"
        className="underline underline-offset-4"
        onClick={onRetry}
      >
        {t("system.tryAgain")}
      </button>
    </div>
  );
}
