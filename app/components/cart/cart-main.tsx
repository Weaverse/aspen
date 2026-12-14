import { CART_DRAWER_BEST_SELLER_COUNT } from "~/utils/const";
import { PRIMARY_ACTION_DESKTOP_HOVER } from "~/components/button";
import * as Dialog from "@radix-ui/react-dialog";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { useRef, useState } from "react";
import useScroll from "react-use/esm/useScroll";
import { Link } from "~/components/link";
import { Money } from "~/components/money";
import type { CartApiQueryFragment } from "~/graphql/storefront-types";
import { useTranslatedThemeSettings } from "~/hooks/use-translated-theme-settings";
import { getCartMutationError } from "~/utils/cart-error";
import { CartBestSellers } from "./cart-best-sellers";
import { CartCodeForm } from "./cart-code-form";
import { getCartDisplayLines } from "./cart-display-lines";
import { CartLineItem, PriceLoadingSpinner } from "./cart-line-item";
import { CartPageNote } from "./cart-page-note";
import { useSavedCartTransferPending } from "./cart-saved-for-later";
import {
  AppliedCartCodes,
  CartCheckoutActions,
  CartPageTotals,
  CartProgression,
  CartSummary,
  getCartCodeDiscountAmounts,
  getCartDiscountTotal,
} from "./cart-summary";
import {
  DiscountDialog,
  GiftCardDialog,
  NoteDialog,
} from "./cart-summary-actions";
import type { CartLayout, CartLine, CartWithOptimistic } from "./cart-types";
import { getCartLineRenderKeys } from "./optimistic-cart";
import { useCartStore } from "./store";

export function CartMain({
  layout,
  onClose,
  cart,
}: {
  layout: CartLayout;
  onClose?: () => void;
  cart: CartWithOptimistic | null;
}) {
  const { t } = useTranslation();
  const lineUpdateErrors = useCartStore((state) => state.lineUpdateErrors);
  const lineRemovalErrors = useCartStore((state) => state.lineRemovalErrors);
  const linesCount = Boolean(cart?.lines?.nodes?.length);
  const cartHasItems = Boolean(cart && cart.totalQuantity > 0);
  const errorMessage = getCartMutationError(
    [...lineUpdateErrors.values(), ...lineRemovalErrors.values()][0],
    t,
  );
  return (
    <>
      {!cartHasItems && errorMessage && (
        <p role="alert" className="text-red-700 text-sm">
          {errorMessage}
        </p>
      )}
      {cartHasItems && cart && (
        <CartDetails cart={cart} layout={layout} errorMessage={errorMessage} />
      )}
      {/* Keep the best-seller Quick Shop form mounted until its optimistic add
          settles; unmounting during submit capture prevents the POST. */}
      {(!cartHasItems || cart?.isOptimistic) && (
        <CartEmpty
          hidden={cartHasItems || linesCount}
          onClose={onClose}
          layout={layout}
        />
      )}
    </>
  );
}

export function CartNoteDialogWrapper({
  cartNote,
  cartNoteButtonText,
  layout,
}: {
  cartNote: string;
  cartNoteButtonText: string;
  layout: CartLayout;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className={clsx(
            layout === "page" ? "bg-white" : "bg-[#F0EFED]",
            "rounded-lg px-3 py-2 font-semibold text-sm",
            layout === "drawer" &&
              "max-xl:py-1.5 transition-colors desktop:hover:bg-(--btn-secondary-bg-hover) motion-reduce:transition-none",
          )}
        >
          {cartNoteButtonText}
        </button>
      </Dialog.Trigger>
      <NoteDialog
        cartNote={cartNote}
        open={open}
        onClose={() => setOpen(false)}
        layout={layout}
      />
    </Dialog.Root>
  );
}

export function DiscountCodeDialogWrapper({
  discountCodes,
  discountCodeButtonText,
  layout,
}: {
  discountCodes: CartApiQueryFragment["discountCodes"];
  discountCodeButtonText: string;
  layout: CartLayout;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className={clsx(
            layout === "page" ? "bg-white" : "bg-[#F0EFED]",
            "rounded-lg px-3 py-2 font-semibold text-sm",
            layout === "drawer" &&
              "max-xl:py-1.5 transition-colors desktop:hover:bg-(--btn-secondary-bg-hover) motion-reduce:transition-none",
          )}
        >
          {discountCodeButtonText}
        </button>
      </Dialog.Trigger>
      <DiscountDialog
        discountCodes={discountCodes}
        open={open}
        onClose={() => setOpen(false)}
        layout={layout}
      />
    </Dialog.Root>
  );
}

export function GiftCardDialogWrapper({
  giftCardButtonText,
  layout,
}: {
  giftCardButtonText: string;
  layout: CartLayout;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className={clsx(
            layout === "page" ? "bg-white" : "bg-[#F0EFED]",
            "rounded-lg px-3 py-2 font-semibold text-sm",
            layout === "drawer" &&
              "max-xl:py-1.5 transition-colors desktop:hover:bg-(--btn-secondary-bg-hover) motion-reduce:transition-none",
          )}
        >
          {giftCardButtonText}
        </button>
      </Dialog.Trigger>
      <GiftCardDialog
        open={open}
        onClose={() => setOpen(false)}
        layout={layout}
      />
    </Dialog.Root>
  );
}

export function CartDetails({
  layout,
  cart,
  errorMessage,
}: {
  layout: CartLayout;
  cart: CartWithOptimistic;
  errorMessage: string | null;
}) {
  const { t } = useTranslation();
  let {
    enableFreeShipping,
    enableCartNote,
    cartNoteButtonText,
    enableDiscountCode,
    discountCodeButtonText,
    enableGiftCard,
    giftCardButtonText,
  } = useTranslatedThemeSettings();

  const { note, discountCodes, appliedGiftCards, isOptimistic } = cart;
  const isTransferringCartItem = useSavedCartTransferPending((form) => {
    const intent = form.get("intent");
    return intent === "save" || intent === "restore";
  });
  const checkoutPending = isOptimistic || isTransferringCartItem;
  const drawerDiscountTotal = getCartDiscountTotal(cart.lines.nodes);
  const subtotalBeforeDiscounts =
    Number.parseFloat(cart.cost?.subtotalAmount?.amount || "0") +
    drawerDiscountTotal;

  const mutationError = errorMessage ? (
    <p className="bg-red-50 p-3 text-red-700 text-sm" role="alert">
      {errorMessage}
    </p>
  ) : null;

  const summaryActions = (enableCartNote ||
    enableDiscountCode ||
    enableGiftCard) && (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {enableCartNote && (
        <CartNoteDialogWrapper
          cartNote={note}
          layout={layout}
          cartNoteButtonText={cartNoteButtonText || "Add a note"}
        />
      )}
      {enableDiscountCode && (
        <DiscountCodeDialogWrapper
          discountCodes={discountCodes}
          layout={layout}
          discountCodeButtonText={discountCodeButtonText || "Discount code"}
        />
      )}
      {enableGiftCard && (
        <GiftCardDialogWrapper
          layout={layout}
          giftCardButtonText={giftCardButtonText || "Giftcard"}
        />
      )}
    </div>
  );

  if (layout === "drawer") {
    return (
      // Keep checkout visible while the line items scroll at every viewport.
      <div className="flex min-h-0 w-full flex-1 flex-col gap-4 overflow-hidden max-xl:gap-6">
        {/* Optimistic line mutations retain the server-confirmed cart cost. */}
        {enableFreeShipping && <CartProgression cost={cart.cost} />}
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="hidden-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
            {mutationError}
            <CartLines
              discountCodes={discountCodes}
              lines={cart.lines.nodes}
              layout={layout}
            />
          </div>
          <CartSummary layout={layout} className="mt-auto">
            <AppliedCartCodes
              discountAmounts={getCartCodeDiscountAmounts(cart.lines.nodes)}
              appliedGiftCards={appliedGiftCards}
              discountCodes={discountCodes}
              layout={layout}
            />
            {/* Figma 3572:14579 — the pre-discount subtotal is struck through
                beside the amount actually payable. */}
            <div className="flex items-end gap-2.5 font-semibold">
              <span className="flex-1 text-base">{t("cart.subtotal")}</span>
              {isOptimistic ? (
                <PriceLoadingSpinner />
              ) : cart.cost?.subtotalAmount?.amount ? (
                <>
                  {drawerDiscountTotal > 0 && (
                    <span className="text-(--color-text-light) text-sm line-through">
                      <Money
                        data={{
                          amount: subtotalBeforeDiscounts.toString(),
                          currencyCode: cart.cost.subtotalAmount.currencyCode,
                        }}
                      />
                    </span>
                  )}
                  <span className="text-base">
                    <Money data={cart.cost.subtotalAmount} />
                  </span>
                </>
              ) : (
                "-"
              )}
            </div>
            {appliedGiftCards.length > 0 && (
              <div className="flex items-center justify-between font-semibold">
                <span>{t("cart.remainingToPay")}</span>
                {isOptimistic ? (
                  <PriceLoadingSpinner />
                ) : (
                  <Money data={cart.cost.totalAmount} />
                )}
              </div>
            )}
            <p className="text-(--color-text-light) text-sm">
              {t("cart.shippingTaxesCheckout")}
            </p>
            {summaryActions}
            <CartCheckoutActions
              checkoutUrl={cart.checkoutUrl}
              layout={layout}
              pending={checkoutPending}
            />
          </CartSummary>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {mutationError}
      <div className="grid gap-10 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)] xl:items-start xl:gap-5 min-[1440px]:grid-cols-[900px_440px]">
        <div className="w-full">
          <CartLines
            discountCodes={discountCodes}
            lines={cart.lines.nodes}
            layout={layout}
          />
        </div>
        <CartSummary layout={layout}>
          <div className="min-w-0 space-y-4">
            {(enableDiscountCode || enableGiftCard) && (
              <CartCodeForm
                allowDiscountCode={Boolean(enableDiscountCode)}
                allowGiftCard={Boolean(enableGiftCard)}
                pending={isOptimistic}
              />
            )}
            <AppliedCartCodes
              discountAmounts={getCartCodeDiscountAmounts(cart.lines.nodes)}
              appliedGiftCards={appliedGiftCards}
              discountCodes={discountCodes}
              layout={layout}
            />
          </div>
          <CartPageNote note={note ?? ""} enabled={Boolean(enableCartNote)} />
          <div className="flex flex-col gap-5">
            <CartPageTotals cart={cart} isOptimistic={isOptimistic} />
            <CartCheckoutActions
              checkoutUrl={cart.checkoutUrl}
              layout={layout}
              pending={checkoutPending}
            />
          </div>
        </CartSummary>
      </div>
    </div>
  );
}

export function CartLines({
  layout = "drawer",
  lines: cartLines,
  discountCodes,
}: {
  layout: CartLayout;
  lines: CartLine[];
  discountCodes: CartApiQueryFragment["discountCodes"];
}) {
  const rows = getCartDisplayLines(cartLines);
  const keys = getCartLineRenderKeys(rows.map(({ line }) => line));
  const scrollRef = useRef(null);
  const { y } = useScroll(scrollRef);

  return (
    <div
      ref={scrollRef}
      className={clsx([
        y > 0 ? "border-line-subtle border-t" : "",
        layout === "page" && "w-full",
        layout === "drawer" && "transition",
      ])}
    >
      <ul
        className={clsx(
          layout === "page" && "flex flex-col gap-6",
          layout === "drawer" && "grid gap-6",
        )}
      >
        {rows.map(({ line, members }, index) => (
          <CartLineItem
            key={keys[index]}
            line={line}
            members={members}
            layout={layout}
            discountCodes={discountCodes}
          />
        ))}
      </ul>
    </div>
  );
}

export function CartEmpty({
  hidden = false,
  layout = "drawer",
  onClose,
}: {
  hidden: boolean;
  layout?: CartLayout;
  onClose?: () => void;
}) {
  const { t } = useTranslation();

  let { cartTitleEmpty, buttonStartShopping, enableCartBestSellers } =
    useTranslatedThemeSettings();
  const scrollRef = useRef(null);
  const { y } = useScroll(scrollRef);
  return (
    <div
      ref={scrollRef}
      className={clsx(
        layout === "drawer" && [
          "hidden-scroll h-full min-h-0 w-full content-start space-y-12 overflow-y-auto transition",
          y > 0 ? "border-t" : "",
        ],
        layout === "page" && [
          hidden ? "" : "grid",
          "w-full gap-4 pb-12 md:items-start md:gap-8 lg:gap-12",
        ],
      )}
      hidden={hidden}
    >
      <div className={clsx(layout === "page" && "text-center")}>
        {cartTitleEmpty && <p className="mb-4">{cartTitleEmpty}</p>}
        {buttonStartShopping && (
          <Link
            to={layout === "page" ? "/products" : ""}
            variant="primary"
            className={clsx(
              "uppercase",
              PRIMARY_ACTION_DESKTOP_HOVER,
              layout === "drawer" ? "w-full" : "min-w-48",
            )}
            onClick={onClose}
          >
            {buttonStartShopping}
          </Link>
        )}
      </div>
      {enableCartBestSellers && layout === "drawer" && (
        <div className="grid gap-4">
          <CartBestSellers
            count={CART_DRAWER_BEST_SELLER_COUNT}
            heading={t("cart.shopBestSellers")}
            layout={layout}
            sortKey="BEST_SELLING"
          />
        </div>
      )}
    </div>
  );
}
