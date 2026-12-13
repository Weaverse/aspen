import { ShoppingBagIcon } from "@phosphor-icons/react";
import * as Dialog from "@radix-ui/react-dialog";

import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useRef } from "react";
import { Cart } from "~/components/cart/cart";
import { useCart, useCartStore } from "~/components/cart/store";
import { AnimatedDrawer } from "../animate-drawer";
import { DrawerPanel } from "./drawer-panel";
import { NavbarCount } from "./navbar-count";

export function toggleCartDrawer(open: boolean) {
  useCartStore.getState().toggle(open);
}

export function useCartDrawerState() {
  const isOpen = useCartStore((state) => state.isOpen);
  const closeCartDrawer = useCartStore((state) => state.close);
  const openCartDrawer = useCartStore((state) => state.open);

  return {
    isOpen,
    closeCartDrawer,
    openCartDrawer,
    toggleCartDrawer,
  };
}

export function CartDrawer() {
  const { t } = useTranslation();
  const cart = useCart();
  const publish = (event: string, data: unknown) =>
    window.dataLayer?.push({ event, data });
  const { isOpen, closeCartDrawer } = useCartDrawerState();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<{
    dialog: HTMLElement;
    element: HTMLElement | null;
  }>(null);

  function rememberPreviousFocus(event: Event) {
    const openDialog = '[role="dialog"][data-state="open"]';
    const element = document.activeElement;
    const focusedDialog = element?.closest<HTMLElement>(openDialog);
    // An asynchronous add can disable or remove the button before Cart opens.
    const dialog =
      focusedDialog && focusedDialog !== event.target
        ? focusedDialog
        : [...document.querySelectorAll<HTMLElement>(openDialog)]
            .filter((panel) => panel !== event.target)
            .at(-1);
    previousFocus.current = dialog
      ? {
          dialog,
          element:
            element instanceof HTMLElement && dialog.contains(element)
              ? element
              : null,
        }
      : null;
  }

  function restorePreviousFocus(event: Event) {
    const previous = previousFocus.current;
    previousFocus.current = null;
    if (
      previous?.dialog.isConnected &&
      previous.dialog.dataset.state === "open"
    ) {
      event.preventDefault();
      previous.element?.focus({ preventScroll: true });
      if (!previous.dialog.contains(document.activeElement)) {
        previous.dialog.focus({ preventScroll: true });
      }
    } else if (triggerRef.current) {
      event.preventDefault();
      triggerRef.current.focus({ preventScroll: true });
    }
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={toggleCartDrawer}>
      <Dialog.Trigger
        ref={triggerRef}
        aria-label={t("accessibility.openCart")}
        onClick={() => publish("custom_sidecart_viewed", { cart })}
        className="relative flex size-5 shrink-0 items-center focus:ring-border before:absolute before:-inset-2"
      >
        <span className="flex size-5 shrink-0 items-center justify-center">
          <ShoppingBagIcon className="size-5" />
        </span>
        <NavbarCount count={cart?.totalQuantity ?? 0} />
      </Dialog.Trigger>
      <AnimatedDrawer
        open={isOpen}
        flush
        onOpenAutoFocus={rememberPreviousFocus}
        onCloseAutoFocus={restorePreviousFocus}
      >
        <DrawerPanel
          title={t("cart.title")}
          closeLabel={t("accessibility.closeCart")}
        >
          <Cart layout="drawer" onClose={closeCartDrawer} />
        </DrawerPanel>
      </AnimatedDrawer>
    </Dialog.Root>
  );
}
