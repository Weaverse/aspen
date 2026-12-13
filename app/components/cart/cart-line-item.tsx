import { Tag, X } from "@phosphor-icons/react";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { Image } from "~/components/image";
import { Link } from "~/components/link";
import { Money } from "~/components/money";
import { SubscriptionLineItem } from "~/components/subscriptions/subscription-line-item";
import type { CartApiQueryFragment } from "~/graphql/storefront-types";
import { calculateAspectRatio } from "~/utils/image";
import { toggleCartDrawer } from "../layout/cart-drawer";
import { CartLineQuantityAdjust } from "./cart-line-qty-adjust";
import {
  SaveCartLineForLater,
  useSavedCartTransferPending,
} from "./cart-saved-for-later";
import type { CartLayout, CartLine } from "./cart-types";
import {
  DRAWER_LINE_BODY_CLASS,
  DRAWER_LINE_CLASS,
  DRAWER_LINE_IMAGE_CLASS,
  DRAWER_LINE_MEDIA_CLASS,
  DRAWER_LINE_TITLE_CLASS,
} from "./drawer-frame";
import { useCartStore } from "./store";

const cartCodeBadgeClassName =
  "flex items-center gap-2 bg-(--color-background-subtle-2) px-2 py-1 font-['DM_Sans'] text-[12px] font-normal not-italic leading-none tracking-[0.24px] text-(--color-text-subtle)";

export function CartLineItem({
  line,
  members,
  layout,
  discountCodes,
}: {
  line: CartLine;
  members?: CartLine[];
  layout: CartLayout;
  discountCodes: CartApiQueryFragment["discountCodes"];
}) {
  const { t } = useTranslation();
  const isSaving = useSavedCartTransferPending(
    (form) =>
      form.get("intent") === "save" &&
      (form.get("lineId") === line?.id ||
        form.get("variantId") === line?.merchandise.id),
  );

  if (!line?.id) {
    return null;
  }

  const { id, quantity, merchandise, isOptimistic } = line;
  const memberIds = members?.map((member) => member.id);
  const actionPending = isSaving || Boolean(members && isOptimistic);

  if (typeof quantity === "undefined" || !merchandise?.product) {
    return null;
  }

  let { image, title, product, selectedOptions } = merchandise;
  let url = `/products/${product.handle}`;
  if (selectedOptions?.length) {
    let params = new URLSearchParams();
    for (const option of selectedOptions) {
      params.append(option.name, option.value);
    }
    url += `?${params.toString()}`;
  }

  return (
    <li
      className={clsx(
        "relative transition-all duration-300",
        layout === "drawer"
          ? DRAWER_LINE_CLASS
          : "flex h-full flex-col items-center overflow-hidden rounded-(--radius-md) md:flex-row",
        isOptimistic && "opacity-70",
        id.startsWith("optimistic-") && "pointer-events-none",
      )}
    >
      {/* Thumbnail */}
      <div
        className={clsx(
          layout === "drawer"
            ? DRAWER_LINE_MEDIA_CLASS
            : "aspect-square w-full md:h-[360px] md:w-[360px] md:shrink-0",
        )}
      >
        {image && (
          <Image
            width={layout === "drawer" ? 140 : 360}
            height={layout === "drawer" ? 140 : 360}
            data={image}
            className={clsx(
              "!object-cover",
              layout === "drawer"
                ? DRAWER_LINE_IMAGE_CLASS
                : "h-full w-full rounded",
            )}
            alt={title}
            aspectRatio={calculateAspectRatio(image, "1/1")}
          />
        )}
      </div>

      {/* Info Section */}
      <div
        className={clsx(
          "flex flex-col",
          layout === "drawer"
            ? DRAWER_LINE_BODY_CLASS
            : "h-full w-full bg-[var(--Background-Background,#FFF)] p-6 md:h-[360px]",
        )}
      >
        {layout === "page" ? (
          // Page Layout - New Design
          <div className="flex h-full flex-col justify-between gap-4">
            <div>
              {/* Title and Close Button */}
              <div className="mb-4 flex items-center justify-between gap-1">
                <div className="flex-1">
                  {product?.handle ? (
                    <Link to={url} onClick={() => toggleCartDrawer(false)}>
                      <span className="line-clamp-1 font-semibold uppercase">
                        {product?.title || ""}
                      </span>
                    </Link>
                  ) : (
                    <p className="line-clamp-1 font-semibold tracking-wide">
                      {product?.title || ""}
                    </p>
                  )}
                </div>
                <ItemRemoveButton
                  lineId={id}
                  memberIds={memberIds}
                  productTitle={product?.title || title}
                  className="h-4 w-4"
                  layout={layout}
                  disabled={actionPending}
                />
              </div>

              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <CartLineOptions selectedOptions={selectedOptions} showSize />
                </div>
                <SaveCartLineForLater
                  line={line}
                  grouped={Boolean(members)}
                  className="min-w-0 flex-1 items-end text-right"
                />
              </div>
            </div>

            <div className="flex flex-col items-start gap-4">
              {/* Show applied discounts before the delivery plan and pricing. */}
              <CartLineDiscountBadges
                discountCodes={discountCodes}
                line={line}
              />
              <SubscriptionLineItem line={line as any} />

              {/* Quantity and Pricing */}
              <div className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
                <CartLineQuantityAdjust
                  line={line}
                  members={members}
                  disabled={actionPending}
                />
                <div className="justify-self-end text-right font-semibold max-lg:text-sm max-lg:leading-(--body-base-line-height) max-lg:tracking-[0.02em]">
                  <CartLinePrice
                    line={line}
                    amountType="total"
                    fontWeight="semibold"
                    as="span"
                    isLoading={isOptimistic}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          // Drawer Layout - Original Design
          <>
            {/* Keep the cart actions below the quantity and price. */}
            <div className="flex min-h-0 flex-1 flex-col items-start gap-2 max-md:flex-none">
              <div className="flex w-full flex-col gap-1">
                {product?.handle ? (
                  <Link
                    to={url}
                    className="w-full justify-start text-left max-xl:leading-5"
                    onClick={() => toggleCartDrawer(false)}
                  >
                    <span className={DRAWER_LINE_TITLE_CLASS}>
                      {product?.title || ""}
                    </span>
                  </Link>
                ) : (
                  <p className={DRAWER_LINE_TITLE_CLASS}>
                    {product?.title || ""}
                  </p>
                )}
                <CartLineOptions selectedOptions={selectedOptions} />
              </div>
              <SubscriptionLineItem
                line={line as any}
                className="max-xl:max-w-full max-md:[&>span]:truncate max-md:[&>svg]:shrink-0"
              />
            </div>
            <div className="flex flex-col items-start gap-4 max-md:mt-auto max-md:gap-2">
              <div className="flex w-full flex-wrap items-center gap-2 max-md:h-7.5 max-md:flex-nowrap">
                <CartLineQuantityAdjust
                  line={line}
                  members={members}
                  disabled={actionPending}
                />
                <CartLinePrice
                  line={line}
                  amountType="total"
                  as="span"
                  className="ml-auto max-md:shrink-0 max-md:whitespace-nowrap"
                  isLoading={isOptimistic}
                />
              </div>
              <div className="flex w-full items-baseline justify-between gap-2">
                <ItemRemoveButton
                  lineId={id}
                  memberIds={memberIds}
                  productTitle={product?.title || title}
                  className="shrink-0"
                  layout={layout}
                  disabled={actionPending}
                />
                <SaveCartLineForLater
                  line={line}
                  grouped={Boolean(members)}
                  className="min-w-0 items-end text-right"
                />
              </div>
            </div>
          </>
        )}
      </div>
    </li>
  );
}

export function CartLineOptions({
  selectedOptions,
  showSize = false,
}: {
  selectedOptions: CartLine["merchandise"]["selectedOptions"];
  showSize?: boolean;
}) {
  const visibleOptions = selectedOptions.filter(
    (option) =>
      [
        "color",
        "colour",
        "colors",
        "colours",
        ...(showSize ? ["size"] : []),
      ].includes(option.name.trim().toLowerCase()) &&
      option.value.toLowerCase() !== "default title",
  );

  if (!visibleOptions.length) {
    return null;
  }

  return (
    <div className="flex flex-col font-normal text-(--color-text-subtle)">
      {visibleOptions.map((option) => (
        <span key={`${option.name}-${option.value}`}>
          {option.name} {option.value}
        </span>
      ))}
    </div>
  );
}

export function CartLineDiscountBadges({
  line,
  discountCodes,
}: {
  line: CartLine;
  discountCodes: CartApiQueryFragment["discountCodes"];
}) {
  const { t } = useTranslation();

  const allocations = line.discountAllocations ?? [];
  const applicableCodes = discountCodes.filter(
    (discount) => discount.applicable,
  );

  if (!allocations.length) {
    return null;
  }

  return (
    <div className="flex flex-col items-start gap-2">
      {allocations.map((allocation, index) => {
        const code =
          ("code" in allocation && allocation.code) ||
          (!("title" in allocation && allocation.title) &&
            applicableCodes[index]?.code);
        const label =
          code ||
          ("title" in allocation && allocation.title) ||
          t("cart.discount");

        return (
          <span
            key={`${label}-${allocation.discountedAmount.amount}-${index}`}
            className={clsx(
              cartCodeBadgeClassName,
              "rounded-[var(--Radius-border-radius-sm,8px)]",
            )}
          >
            <Tag size={16} className="shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">
              <span className={code ? "uppercase" : undefined}>{label}</span> (-
              <Money as="span" data={allocation.discountedAmount} />)
            </span>
          </span>
        );
      })}
    </div>
  );
}

export function ItemRemoveButton({
  lineId,
  memberIds,
  productTitle,
  className,
  layout,
  disabled,
}: {
  lineId: CartLine["id"];
  memberIds?: string[];
  productTitle: string;
  className?: string;
  layout: CartLayout;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const isPending = useCartStore((state) =>
    state.pendingLineRemovals.has(lineId),
  );

  return (
    <button
      className={clsx(
        "flex items-center justify-center disabled:cursor-not-allowed disabled:text-(--color-text-light)",
        className,
      )}
      type="button"
      disabled={disabled || isPending || lineId.startsWith("optimistic-")}
      aria-label={t("cart.removeItem", { product: productTitle })}
      onClick={() =>
        useCartStore.getState().stageLineRemoval(lineId, memberIds)
      }
    >
      {layout === "page" && <X className="h-4 w-4" />}
      {layout === "drawer" && (
        <span className="text-xs uppercase underline underline-offset-2">
          {t("cart.remove")}
        </span>
      )}
    </button>
  );
}

export function PriceLoadingSpinner({
  className = "",
}: {
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <svg
        aria-hidden="true"
        className="h-4 w-4 animate-spin text-gray-400"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
      <span className="sr-only">{t("cart.loading")}</span>
    </div>
  );
}

export function CartLinePrice({
  line,
  amountType = "total",
  isLoading = false,
  fontWeight = "semibold",
  ...passthroughProps
}: {
  line: CartLine;
  amountType?: "unit" | "total" | "compareAt";
  isLoading?: boolean;
  fontWeight?: "normal" | "semibold";
  [key: string]: any;
}) {
  if (!(line?.cost?.amountPerQuantity && line?.cost?.totalAmount)) {
    return null;
  }

  const moneyV2 =
    amountType === "unit"
      ? line.cost.amountPerQuantity
      : amountType === "compareAt"
        ? line.cost.compareAtAmountPerQuantity
        : line.cost.totalAmount;

  if (moneyV2 == null) {
    return null;
  }

  if (isLoading) {
    return <PriceLoadingSpinner className={passthroughProps.className} />;
  }

  return (
    <Money
      withoutTrailingZeros
      {...passthroughProps}
      data={moneyV2}
      className={clsx(
        fontWeight === "normal" ? "font-normal" : "font-semibold",
        passthroughProps.className,
      )}
    />
  );
}
