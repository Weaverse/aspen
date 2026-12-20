import { CircleNotchIcon, XIcon } from "@phosphor-icons/react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence } from "framer-motion";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useFetcher } from "react-router";
import { AnimatedDrawer } from "~/components/animate-drawer";
import { useCartStore } from "~/components/cart/store";
import { DrawerPanel } from "~/components/layout/drawer-panel";
import { QuickShopFade } from "~/components/product/quick-shop-fade";
import { QUICK_SHOP_OVERLAY_CLASS } from "~/components/product/quick-shop-frame";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import { useQuickViewScrollbar } from "~/hooks/use-quick-view-scrollbar";
import { useThemivoTranslation } from "~/hooks/use-themivo-translation";
import type { loader } from "~/routes/($locale).wishlist";
import type { WishlistOrderHistory } from "./use-wishlist-item-order";
import { ThemivoWishlistPage } from "./themivo-wishlist-page";
import {
  WISHLIST_POPUP_FRAME_CLASS,
  WISHLIST_POPUP_SURFACE_CLASS,
} from "./wishlist-popup-frame";

export function ThemivoWishlistDialog({
  mode,
  label,
  triggerClassName,
  children,
}: {
  mode: "drawer" | "popup";
  label: string;
  triggerClassName: string;
  children: ReactNode;
}) {
  const t = useThemivoTranslation();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const openCartAfterExit = useRef(false);
  const orderHistory = useRef<WishlistOrderHistory>(new Map());
  const closeLabel = t(
    "wishlist.dialogClose",
    undefined,
    "accessibility.close",
  );

  useQuickViewScrollbar(mode === "popup" && open);

  function openCart() {
    if (mode === "popup") {
      useCartStore.getState().open();
      return;
    }
    openCartAfterExit.current = true;
    setOpen(false);
  }

  function handleExit() {
    if (!open && openCartAfterExit.current) {
      openCartAfterExit.current = false;
      useCartStore.getState().open();
    }
  }

  function handleCloseFocus(event: Event) {
    if (openCartAfterExit.current || useCartStore.getState().isOpen) {
      event.preventDefault();
    } else if (triggerRef.current) {
      event.preventDefault();
      triggerRef.current.focus({ preventScroll: true });
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        ref={triggerRef}
        aria-label={label}
        className={triggerClassName}
      >
        {children}
      </Dialog.Trigger>
      {mode === "drawer" ? (
        <AnimatedDrawer
          open={open}
          flush
          surfaceClassName="max-md:w-[calc(100vw-var(--spacing)*8)]"
          onCloseAutoFocus={handleCloseFocus}
          onExitComplete={handleExit}
        >
          <DrawerPanel title={t("wishlist.title")} closeLabel={closeLabel}>
            <WishlistDialogContent
              mode="drawer"
              onAdded={openCart}
              orderHistory={orderHistory.current}
            />
          </DrawerPanel>
        </AnimatedDrawer>
      ) : (
        <WishlistPopup
          open={open}
          title={t("wishlist.title")}
          closeLabel={closeLabel}
          onCloseAutoFocus={handleCloseFocus}
        >
          <WishlistDialogContent
            mode="popup"
            onAdded={openCart}
            orderHistory={orderHistory.current}
          />
        </WishlistPopup>
      )}
    </Dialog.Root>
  );
}

function WishlistPopup({
  open,
  title,
  closeLabel,
  children,
  onCloseAutoFocus,
}: {
  open: boolean;
  title: string;
  closeLabel: string;
  children: ReactNode;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const t = useThemivoTranslation();

  return (
    <Dialog.Portal forceMount>
      <AnimatePresence>
        {open && (
          <>
            <Dialog.Overlay forceMount>
              <QuickShopFade className={QUICK_SHOP_OVERLAY_CLASS} />
            </Dialog.Overlay>
            <Dialog.Content
              forceMount
              data-wishlist-mode="popup"
              className={WISHLIST_POPUP_FRAME_CLASS}
              onCloseAutoFocus={onCloseAutoFocus}
            >
              <QuickShopFade className={WISHLIST_POPUP_SURFACE_CLASS}>
                <header className="flex shrink-0 flex-col gap-3 pe-7">
                  <Dialog.Title className="font-heading text-[2.3125rem] leading-[1.1] tracking-[-0.02em] uppercase">
                    {title}
                  </Dialog.Title>
                  <Dialog.Description className="text-(--color-text-light) text-sm tracking-[0.01em]">
                    {t("wishlist.pageDescription")}
                  </Dialog.Description>
                </header>
                <Dialog.Close
                  type="button"
                  aria-label={closeLabel}
                  className="absolute end-3 top-3 flex size-6 items-center justify-center rounded-(--radius-xs) focus-visible:outline-2"
                >
                  <XIcon aria-hidden="true" className="size-4" />
                </Dialog.Close>
                {children}
              </QuickShopFade>
            </Dialog.Content>
          </>
        )}
      </AnimatePresence>
    </Dialog.Portal>
  );
}

function WishlistDialogContent({
  onAdded,
  mode,
  orderHistory,
}: {
  onAdded: () => void;
  mode: "drawer" | "popup";
  orderHistory: WishlistOrderHistory;
}) {
  const t = useThemivoTranslation();
  const [menuContainer, setMenuContainer] = useState<HTMLElement | null>(null);
  // Render above the scroll area while staying inside the dialog's focus trap.
  const attachMenuContainer = useCallback((node: HTMLDivElement | null) => {
    if (node) {
      setMenuContainer(node.closest<HTMLElement>('[role="dialog"]'));
    }
  }, []);
  const path = usePrefixPathWithLocale("/wishlist");
  const { data, load, state } = useFetcher<typeof loader>();
  useEffect(() => {
    load(path);
  }, [load, path]);

  return (
    <div
      ref={attachMenuContainer}
      className="@container/wishlist flex min-h-0 w-full flex-1 flex-col"
      data-wishlist-mode={mode === "drawer" ? mode : undefined}
      aria-busy={state !== "idle"}
    >
      {data ? (
        <ThemivoWishlistPage
          wishlist={data}
          overlay={{
            mode,
            navigate: load,
            onAdded,
            pending: state !== "idle",
            menuContainer,
            orderHistory,
          }}
        />
      ) : (
        <output className="flex flex-1 items-center justify-center text-sm">
          <CircleNotchIcon
            aria-hidden="true"
            className="size-6 animate-spin motion-reduce:animate-none"
          />
          <span className="sr-only">
            {t("wishlist.dialogLoading", undefined, "system.loading")}
          </span>
        </output>
      )}
    </div>
  );
}
