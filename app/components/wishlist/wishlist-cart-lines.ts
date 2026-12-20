import { useShallow } from "zustand/react/shallow";
import { getAddableCartLines, useCartStore } from "~/components/cart/store";
import { useInventoryPoliciesForVariants } from "~/components/cart/use-cart-inventory-policy";
import type { hydrateThemivoItems } from "~/utils/themivo-products.server";

type WishlistItem = Awaited<ReturnType<typeof hydrateThemivoItems>>[number];

export function wishlistCartLine(item: WishlistItem, saved: boolean) {
  if (!item.merchandiseId) {
    return null;
  }
  return {
    wishlistAction: saved ? ("restore" as const) : ("add" as const),
    merchandiseId: item.merchandiseId,
    quantity: item.quantity,
    selectedVariant: item.inventory,
  };
}

export function useWishlistInventoryPolicies(items: WishlistItem[]) {
  const quantities = new Map<string, number>();
  for (const item of items) {
    if (item.merchandiseId) {
      const id = item.merchandiseId;
      quantities.set(id, (quantities.get(id) ?? 0) + item.quantity);
    }
  }
  const ids = items.flatMap((item) => {
    const id = item.merchandiseId;
    const stock = item.inventory?.quantityAvailable;
    return id &&
      typeof stock === "number" &&
      stock >= 0 &&
      stock < (quantities.get(id) ?? 0)
      ? [id]
      : [];
  });
  useInventoryPoliciesForVariants(ids);
}

export function useAddableWishlistItems(items: WishlistItem[], saved: boolean) {
  const lines = items.flatMap((item) => {
    const line = wishlistCartLine(item, saved);
    return line ? [{ ...line, item }] : [];
  });
  return useCartStore(
    useShallow((state) =>
      getAddableCartLines(state, lines).map(({ item }) => item),
    ),
  );
}

export function wishlistItemsToCartLines(items: WishlistItem[]) {
  return items.flatMap(({ merchandiseId, quantity }) =>
    merchandiseId ? [{ merchandiseId, quantity }] : [],
  );
}
