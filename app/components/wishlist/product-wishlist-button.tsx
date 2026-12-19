import { createElement, useEffect } from "react";
import { useFetcher, useRouteLoaderData } from "react-router";
import { variants } from "~/components/button";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import { useThemivoTranslation } from "~/hooks/use-themivo-translation";
import type { RootLoader } from "~/root";
import { cn } from "~/utils/cn";
import { translateError } from "~/utils/translated-error";
import { themivoButtonAppearance } from "./themivo-button-appearance";
import { wishlistControlHeight } from "./themivo-wishlist-page-styles";
import { WishlistIcon } from "./wishlist-icon";
import { useWishlist } from "./wishlist-provider";

export function ProductWishlistButton({
  productId,
  variantId,
  defaultVariantId,
  productTitle,
  useAspenAppearance = false,
  onImage: imagePlacement,
  compact = false,
  className,
}: {
  productId: string;
  variantId?: string;
  defaultVariantId?: string;
  productTitle: string;
  useAspenAppearance?: boolean;
  onImage?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const t = useThemivoTranslation();
  const preview = useRouteLoaderData<RootLoader>("root");
  const {
    error,
    isHidden,
    isLoading,
    isUpdating,
    isWishlisted,
    setupRequired,
    themivo,
    toggle,
  } = useWishlist();
  const appearance = preview?.themivoAppearance;
  const onImage = imagePlacement ?? appearance?.productPlacement === "image";
  const belowCart =
    !onImage && !compact && appearance?.productPlacement === "form";
  const aspenBelowCart = belowCart && useAspenAppearance;
  const display =
    onImage || compact ? "icon" : (appearance?.productDisplay ?? "icon");
  const wrapLabel = belowCart && display !== "icon";
  const fullWidth = !onImage && appearance?.productFullWidth === true;
  const saved = isWishlisted(productId, variantId, defaultVariantId);
  const updating = isUpdating(productId, variantId, defaultVariantId);
  const hidden = isHidden(productId);
  const countEnabled =
    themivo &&
    !preview?.themivoScriptShop &&
    appearance?.productShowCount === true &&
    !onImage &&
    !compact &&
    !hidden &&
    !isLoading;
  const countPath = usePrefixPathWithLocale("/api/wishlist");
  const { data: countData, load: loadCount } = useFetcher<{
    productId: string;
    count: number | null;
  }>();
  useEffect(() => {
    if (countEnabled && !updating) {
      loadCount(`${countPath}?countProduct=${encodeURIComponent(productId)}`);
    }
  }, [countEnabled, countPath, loadCount, productId, updating]);
  const count =
    countEnabled && countData?.productId === productId ? countData.count : null;
  const label = t(saved ? "wishlist.remove" : "wishlist.add", {
    product: productTitle,
  });
  const buttonText = aspenBelowCart
    ? t(saved ? "wishlist.inWishlist" : "wishlist.addShort")
    : display !== "icon"
      ? t(saved ? "wishlist.removeShort" : "wishlist.addShort")
      : undefined;
  const accessibleLabel = buttonText ? `${buttonText}. ${productTitle}` : label;

  const numericId = /^gid:\/\/shopify\/Product\/(\d+)$/.exec(productId)?.[1];
  if (preview?.themivoScriptShop && numericId) {
    const numericVariantId = /^gid:\/\/shopify\/ProductVariant\/(\d+)$/.exec(
      variantId ?? "",
    )?.[1];
    return createElement("wl-button", {
      "product-id": numericId,
      "variant-id": numericVariantId,
      "data-wl-image": onImage ? "" : undefined,
      className,
    });
  }

  if (hidden) {
    return null;
  }

  return (
    <button
      type="button"
      aria-busy={updating}
      aria-label={
        count === null
          ? accessibleLabel
          : `${accessibleLabel}. ${t("wishlist.productCount", { count })}`
      }
      aria-pressed={saved}
      className={cn(
        productWishlistButtonStyles({
          aspenBelowCart,
          belowCart,
          fullWidth,
          hasTextOrCount: display !== "icon" || count !== null,
          saved,
          useAspenAppearance,
          wrapLabel,
        }),
        className,
      )}
      style={
        aspenBelowCart
          ? undefined
          : themivoButtonAppearance(useAspenAppearance ? null : appearance, {
              iconOnly: display === "icon" && count === null,
              fullWidth,
              wrapLabel,
            })
      }
      disabled={isLoading || updating}
      onClick={() => toggle(productId, variantId, defaultVariantId)}
      title={
        setupRequired
          ? t("wishlist.setupRequired")
          : error
            ? translateError(t, error)
            : label
      }
    >
      {aspenBelowCart && <span>{buttonText}</span>}
      {(aspenBelowCart || display !== "text") && (
        <WishlistIcon
          className={cn(
            aspenBelowCart
              ? "size-3.5 shrink-0"
              : useAspenAppearance
                ? "size-5"
                : "size-6",
            updating && "animate-pulse",
            wrapLabel && "shrink-0",
          )}
          saved={saved}
          useThemivoAppearance={!useAspenAppearance}
        />
      )}
      {!aspenBelowCart &&
        buttonText &&
        (wrapLabel ? (
          <span className="min-w-0 wrap-anywhere">{buttonText}</span>
        ) : (
          buttonText
        ))}
      {count !== null && <span className="text-xs">{count}</span>}
    </button>
  );
}

function productWishlistButtonStyles({
  aspenBelowCart,
  belowCart,
  fullWidth,
  hasTextOrCount,
  saved,
  useAspenAppearance,
  wrapLabel,
}: {
  aspenBelowCart: boolean;
  belowCart: boolean;
  fullWidth: boolean;
  hasTextOrCount: boolean;
  saved: boolean;
  useAspenAppearance: boolean;
  wrapLabel: boolean;
}) {
  if (aspenBelowCart) {
    return [
      variants({ variant: "outline" }),
      "w-full bg-transparent py-4.75 whitespace-normal uppercase hover:border-(--btn-outline-border) hover:text-(--btn-outline-text) motion-reduce:transition-none",
    ];
  }
  return [
    "inline-flex size-[54px] shrink-0 items-center justify-center rounded-lg border border-line-subtle bg-background text-body transition-[background-color,border-color,color,opacity,transform]",
    "hover:border-line hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-body",
    "disabled:cursor-wait disabled:opacity-50",
    saved && "border-line",
    useAspenAppearance && "size-9 rounded-full border-0 bg-transparent",
    hasTextOrCount && "min-w-fit gap-2 px-3 whitespace-nowrap",
    wrapLabel &&
      `h-auto ${wishlistControlHeight} w-auto min-w-0 max-w-full py-1.5 text-center whitespace-normal`,
    belowCart && !fullWidth && "self-start",
    fullWidth && "w-full",
  ];
}
