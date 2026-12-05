import { PRIMARY_ACTION_DESKTOP_HOVER } from "~/components/button";
import { EyeIcon } from "@phosphor-icons/react";
import {
  createSchema,
  IMAGES_PLACEHOLDERS,
  useTranslation,
  type WeaverseComponentLoaderArgs,
  type WeaverseComponentProps,
  type WeaverseProduct,
  type WeaverseVideo,
} from "@weaverse/hydrogen/react-router";
import { forwardRef, lazy, Suspense, useRef, useState } from "react";
import { Image } from "~/components/image";
import { Link } from "~/components/link";
import { AddToCartButton } from "~/components/product/add-to-cart-button";
import { QuickShopTrigger } from "~/components/product/quick-shop";
import { SpacedMoney } from "~/components/product/variant-prices";
import { PRODUCT_QUERY } from "~/graphql/queries";
import type { ProductQuery } from "~/graphql/storefront-types";
import { useTranslatedText } from "~/hooks/use-translated-text";
import { useTranslatedThemeSettings } from "~/hooks/use-translated-theme-settings";
import { CACHE_DEFAULT } from "~/utils/cache";
import { cn } from "~/utils/cn";
import { useClientReady } from "~/utils/react-player";
import { unwrapStorefront } from "~/utils/storefront";

const ReactPlayer = lazy(() => import("react-player"));

const VideoPlaceholder = () => {
  const { t } = useTranslation();

  return (
    <div className="absolute inset-0 flex h-full w-full items-center justify-center bg-gray-100">
      <Image
        data={{ url: IMAGES_PLACEHOLDERS.image, altText: t("video.none") }}
        sizes="auto"
        className="absolute inset-0 h-full w-full"
      />
      <div className="relative flex flex-col items-center gap-4 text-gray-400">
        <p className="font-medium text-sm">{t("video.none")}</p>
      </div>
    </div>
  );
};

interface VideoItemData {
  video: WeaverseVideo;
  product?: WeaverseProduct;
  addToCartText?: string;
}

interface VideoItemProps
  extends
    WeaverseComponentProps<Awaited<ReturnType<typeof loader>>>,
    VideoItemData {}

let VideoItem = forwardRef<HTMLDivElement, VideoItemProps>((props, ref) => {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [cartMutation, setCartMutation] = useState({
    pending: false,
    hasError: false,
  });
  const quickAddButtonRef = useRef<HTMLButtonElement>(null);
  const translateText = useTranslatedText();
  const { quickShopButtonTextOpen } = useTranslatedThemeSettings();

  const { t } = useTranslation();
  let {
    video,
    product,
    addToCartText: rawI18nAddToCartText = "Add to Cart",
    loaderData,
    ...rest
  } = props;
  const addToCartText = translateText(
    rawI18nAddToCartText,
    "themeContent.sectionsVideosVideo.addToCartText",
  );

  const hasVideo = Boolean(video?.url?.trim());
  const clientReady = useClientReady();

  const productData = loaderData?.product;
  const selectedVariant = productData?.selectedOrFirstAvailableVariant;
  const cartButtonText = selectedVariant?.availableForSale
    ? addToCartText
    : t("product.soldOut");
  const productImage = selectedVariant?.image || productData?.featuredImage;
  const productUrl = productData?.handle
    ? `/products/${productData.handle}`
    : undefined;

  return (
    <div
      ref={ref as any}
      {...rest}
      className="group relative flex aspect-(--aspect-ratio) h-full w-full flex-[1_0_0] flex-col items-start gap-5 overflow-hidden rounded-[12px] bg-[#EDEDED] md:h-[670.222px] md:aspect-[9/16] lg:h-full lg:aspect-(--aspect-ratio)"
    >
      {hasVideo ? (
        <div className="absolute inset-0 h-full w-full">
          {clientReady ? (
            <Suspense fallback={<VideoPlaceholder />}>
              <ReactPlayer
                src={video.url}
                playing
                autoPlay
                muted
                loop
                playsInline
                controls={false}
                width="100%"
                height="100%"
                config={{
                  youtube: {
                    rel: 0,
                    fs: 0,
                    iv_load_policy: 3,
                  },
                }}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            </Suspense>
          ) : (
            <VideoPlaceholder />
          )}
        </div>
      ) : (
        <VideoPlaceholder />
      )}

      {productData && selectedVariant && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-auto min-h-[124px] overflow-hidden">
          <div
            className={cn(
              "pointer-events-none flex h-full min-h-[124px] translate-y-full flex-col justify-end transition-transform duration-500 ease-out group-hover:pointer-events-auto group-hover:translate-y-0 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 max-lg:pointer-events-auto max-lg:translate-y-0",
              (cartMutation.pending || cartMutation.hasError) &&
                "pointer-events-auto translate-y-0",
            )}
          >
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-full bg-gradient-to-t from-[#71685F]/85 to-transparent" />

            <div className="relative mx-3 mb-3 flex min-h-[100px] rounded-[12px] bg-white text-[#343231]">
              {productImage && productUrl && (
                <Link
                  to={productUrl}
                  className="h-[100px] w-[100px] shrink-0 overflow-hidden rounded-[12px] bg-[#F4F4F5]"
                  aria-label={t("product.viewProduct", {
                    product: productData.title,
                  })}
                >
                  <Image
                    data={productImage}
                    width={200}
                    sizes="100px"
                    className="h-full w-full"
                    alt={productImage.altText || productData.title}
                  />
                </Link>
              )}

              <div className="flex min-w-0 flex-1 flex-col px-4 py-3">
                <Link
                  to={productUrl || "#"}
                  className="justify-start! truncate font-dm-sans! font-normal! text-[12px]! leading-none! tracking-[0.24px]!"
                >
                  {productData.title}
                </Link>

                <SpacedMoney
                  data={selectedVariant.price}
                  className="mt-2 font-dm-sans font-normal text-[12px] text-[var(--Text-Text,#343231)] leading-none tracking-[0.24px]"
                />

                <div className="mt-auto flex items-center gap-2">
                  <AddToCartButton
                    loadingStyle="overlay"
                    cartOpenTiming="success"
                    onMutationStateChange={setCartMutation}
                    aria-label={cartButtonText}
                    disabled={!selectedVariant.availableForSale}
                    lines={[
                      {
                        merchandiseId: selectedVariant.id,
                        quantity: 1,
                        selectedVariant,
                      },
                    ]}
                    containerClassName="min-w-0 max-w-full"
                    className={cn(
                      "flex! h-auto! min-h-7 max-w-full min-w-0! items-center! justify-center! whitespace-normal bg-[var(--videos-atc-background,var(--btn-primary-bg))] text-[color:var(--videos-atc-text,var(--btn-primary-text))] [overflow-wrap:anywhere]",
                      PRIMARY_ACTION_DESKTOP_HOVER,
                      "max-desktop:hover:bg-[var(--videos-atc-background,var(--btn-primary-bg))] max-desktop:hover:text-[color:var(--videos-atc-text,var(--btn-primary-text))]",
                    )}
                    style={{
                      padding:
                        "var(--videos-atc-padding-vertical, 8px) var(--videos-atc-padding-horizontal, 12px)",
                      gap: "var(--videos-atc-gap, 8px)",
                      borderRadius: "var(--videos-atc-radius, 8px)",
                      fontFamily: "var(--videos-atc-font-family, 'DM Sans')",
                      fontSize: "var(--videos-atc-font-size, 12px)",
                      fontStyle: "var(--videos-atc-font-style, normal)",
                      fontWeight: "var(--videos-atc-font-weight, 400)",
                      lineHeight: "var(--videos-atc-line-height, 100%)",
                      letterSpacing: "var(--videos-atc-letter-spacing, 0.24px)",
                    }}
                    width="auto"
                    animate={false}
                  >
                    {cartButtonText}
                  </AddToCartButton>

                  {productUrl && (
                    <button
                      ref={quickAddButtonRef}
                      type="button"
                      onClick={() => setQuickAddOpen(true)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#D8D8D8] bg-white"
                      aria-label={
                        quickShopButtonTextOpen || t("product.selectOptions")
                      }
                      aria-haspopup="dialog"
                      aria-expanded={quickAddOpen}
                    >
                      <EyeIcon size={16} weight="regular" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {productData?.handle && selectedVariant && (
        <QuickShopTrigger
          productHandle={productData.handle}
          selectedOptions={selectedVariant.selectedOptions}
          hideTrigger
          open={quickAddOpen}
          onOpenChange={setQuickAddOpen}
          onCloseFocus={() => quickAddButtonRef.current?.focus()}
        />
      )}
    </div>
  );
});

export const loader = async (
  args: WeaverseComponentLoaderArgs<VideoItemData>,
) => {
  const { weaverse, data } = args;
  const { storefront } = weaverse;

  if (!data?.product?.handle?.trim()) {
    return null;
  }

  try {
    const { product } = await storefront
      .graphql(PRODUCT_QUERY, {
        variables: { handle: data.product.handle, selectedOptions: [] },
        cache: CACHE_DEFAULT,
      })
      .then(unwrapStorefront);

    return { product };
  } catch (error) {
    console.error("Error loading video product data:", error);
    return null;
  }
};

export let schema = createSchema({
  type: "video--item",
  title: "Video",
  limit: 4,
  settings: [
    {
      group: "Video",
      inputs: [
        {
          type: "video",
          name: "video",
          label: "Video",
          helpText: "Support YouTube, Vimeo, MP4, WebM, and HLS streams.",
        },
      ],
    },
    {
      group: "Shoppable product",
      inputs: [
        {
          type: "product",
          name: "product",
          label: "Featured product",
          helpText:
            "Optional. When selected, a compact product card appears over the bottom of the video.",
        },
        {
          type: "text",
          name: "addToCartText",
          label: "Add to cart label",
          defaultValue: "Add to Cart",
          condition: "product.not.eq.blank",
        },
      ],
    },
  ],
});

VideoItem.displayName = "VideoItem";

export default VideoItem;
