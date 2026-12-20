import { useLayoutEffect, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { canAddCartLines, useCartStore } from "~/components/cart/store";
import type { hydrateThemivoItems } from "~/utils/themivo-products.server";
import { wishlistCartLine } from "./wishlist-cart-lines";

type Item = Awaited<ReturnType<typeof hydrateThemivoItems>>[number];

type ListOrder = {
  known: Set<string>;
  unavailable: string[];
};

export type WishlistOrderHistory = Map<string, ListOrder>;

export function wishlistItemKey({ productId, variantId }: Item) {
  return `${productId}:${variantId}`;
}

export function useWishlistItemOrder(
  items: Item[],
  {
    saved = false,
    selecting = false,
    history,
    listKey = "",
  }: {
    saved?: boolean;
    selecting?: boolean;
    history?: WishlistOrderHistory;
    listKey?: string;
  } = {},
) {
  const localHistory = useRef<WishlistOrderHistory>(new Map());
  const lastDisplay = useRef<{ listKey: string; keys: string[] }>(undefined);
  const orderHistory = history ?? localHistory.current;
  const previous = orderHistory.get(listKey);
  const byKey = new Map(items.map((item) => [wishlistItemKey(item), item]));
  const unavailableKeys = useCartStore(
    useShallow((state) =>
      items.flatMap((item) => {
        const line = wishlistCartLine(item, saved);
        return !item.needsSellingPlanSelection &&
          (!line || !canAddCartLines(state, [line]))
          ? [wishlistItemKey(item)]
          : [];
      }),
    ),
  );
  const unavailable = new Set(unavailableKeys);
  const previouslyUnavailable = new Set(previous?.unavailable);
  const blockedOrder = [
    ...unavailableKeys.filter(
      (key) => previous?.known.has(key) && !previouslyUnavailable.has(key),
    ),
    ...(previous?.unavailable.filter((key) => unavailable.has(key)) ?? []),
    ...unavailableKeys.filter((key) => !previous?.known.has(key)),
  ];
  const sorted = [
    ...[...byKey.keys()].filter((key) => !unavailable.has(key)),
    ...blockedOrder,
  ];
  const displayOrder =
    selecting && lastDisplay.current?.listKey === listKey
      ? [...new Set([...lastDisplay.current.keys, ...sorted])]
      : sorted;

  useLayoutEffect(() => {
    orderHistory.set(listKey, {
      known: new Set(byKey.keys()),
      unavailable: blockedOrder,
    });
    lastDisplay.current = {
      listKey,
      keys: displayOrder.filter((key) => byKey.has(key)),
    };
  });

  return displayOrder.flatMap((key) => {
    const item = byKey.get(key);
    return item ? [item] : [];
  });
}
