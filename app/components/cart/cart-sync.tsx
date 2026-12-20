import { useEffect, useRef } from "react";
import { type Fetcher, useFetcher, useFetchers } from "react-router";
import { CartForm } from "~/components/cart/cart-action-form";
import type { CartApiQueryFragment } from "~/graphql/storefront-types";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import { CART_ERROR_KEYS } from "~/utils/cart-error";
import {
  canApplyNullCart,
  clearFreshestFetcherCart,
  getCartMutationEpoch,
  getTimestampMs,
  hasCartResponseErrors,
  recordCartMutation,
  recordCompletedCartAdd,
} from "./cart-baseline";
import type { CartMutationResponse } from "./cart-types";
import { useCartStore } from "./store";
import { useCartInventoryPolicy } from "./use-cart-inventory-policy";

const QUANTITY_FETCHER_PREFIX = "cart-line-quantity:";

function getFormInput(fetcher: Fetcher<unknown>) {
  if (!fetcher.formData) {
    return null;
  }
  try {
    return CartForm.getFormInput(fetcher.formData);
  } catch {
    return null;
  }
}

function syncFetcherResponse(fetcher: Fetcher<unknown>) {
  const response = fetcher.data as CartMutationResponse | undefined;
  const formInput = getFormInput(fetcher);
  if (
    response &&
    fetcher.formData &&
    formInput?.action === CartForm.ACTIONS.LinesAdd
  ) {
    // The owner can receive its result before useFetchers leaves submitting.
    recordCompletedCartAdd(fetcher.formData);
  }
  const token = fetcher.formData?.get("cartStageToken");
  const cart = response?.cart;
  if (!hasCartResponseErrors(response) && cart?.id && cart.lines) {
    recordCartMutation(cart);
    const current = useCartStore.getState().serverCart;
    if (getTimestampMs(cart.updatedAt) >= getTimestampMs(current?.updatedAt)) {
      useCartStore.setState({ serverCart: cart, isResolved: true });
    }
  }

  if (typeof token === "string" && response) {
    useCartStore.getState().clearPendingAdd(token);
  }

  if (formInput?.action !== CartForm.ACTIONS.LinesUpdate) {
    return;
  }
  for (const line of formInput.inputs.lines ?? []) {
    if (typeof line.id === "string" && typeof line.quantity === "number") {
      useCartStore
        .getState()
        .settleLineUpdate(line.id, line.quantity, response);
    }
  }
}

/**
 * Captures the retained idle result exposed to a mounted fetcher owner. The
 * root coordinator covers owners that unmount while a request is in flight;
 * both paths reconcile into the same Zustand source of truth.
 */
export function useCartFetcherSync(fetcher: Fetcher<unknown>) {
  const lastResponse = useRef<object | null>(null);
  const response = fetcher.data;
  if (
    fetcher.state !== "submitting" &&
    response &&
    typeof response === "object" &&
    response !== lastResponse.current
  ) {
    lastResponse.current = response;
    queueMicrotask(() => syncFetcherResponse(fetcher));
  }
}

// Keep the router's result available if a reorder or closed drawer removes the
// submitting button before the action settles.
function CartAddResult({
  token,
  fetcherKey,
}: {
  token: string;
  fetcherKey: string;
}) {
  const fetcher = useFetcher({ key: fetcherKey });
  useCartFetcherSync(fetcher);
  useEffect(() => {
    if (fetcher.state === "idle") {
      useCartStore.getState().clearPendingAdd(token);
    }
  }, [fetcher.state, token]);
  return null;
}

/**
 * Owns cart mutation synchronization and per-line quantity queues for the
 * lifetime of the application. Closing a drawer or removing a row therefore
 * cannot discard an action result or a coalesced quantity change.
 */
export function CartStoreSync({
  initialCart,
}: {
  initialCart:
    | CartApiQueryFragment
    | null
    | Promise<CartApiQueryFragment | null>;
}) {
  const fetchers = useFetchers();
  const serverCart = useCartStore((state) => state.serverCart);
  useCartInventoryPolicy(serverCart);
  const pendingLineUpdates = useCartStore((state) => state.pendingLineUpdates);
  const lineUpdatesInFlight = useCartStore(
    (state) => state.lineUpdatesInFlight,
  );
  const pendingLineRemovals = useCartStore(
    (state) => state.pendingLineRemovals,
  );
  const lineRemovalGroups = useCartStore((state) => state.lineRemovalGroups);
  const processedResponses = useRef(new WeakSet<object>());
  const addFetcherKeys = useRef(new Map<string, string>());
  const pendingAdds = useCartStore((state) => state.pendingAdds);
  for (const token of addFetcherKeys.current.keys()) {
    if (!pendingAdds.has(token)) {
      addFetcherKeys.current.delete(token);
    }
  }
  for (const fetcher of fetchers) {
    const token = fetcher.formData?.get("cartStageToken");
    if (typeof token === "string" && pendingAdds.has(token)) {
      addFetcherKeys.current.set(token, fetcher.key);
    }
  }

  for (const fetcher of fetchers) {
    const response = fetcher.data;
    if (
      fetcher.state === "submitting" ||
      !response ||
      typeof response !== "object" ||
      processedResponses.current.has(response)
    ) {
      continue;
    }
    processedResponses.current.add(response);
    // React Router can delete a fetcher as soon as its owning component
    // unmounts. Capture the loading action result before that idle cleanup.
    queueMicrotask(() => syncFetcherResponse(fetcher));
  }

  useEffect(() => {
    const epochAtStart = getCartMutationEpoch();
    let active = true;

    Promise.resolve(initialCart)
      .then((resolved) => {
        if (!active) {
          return;
        }
        useCartStore.setState({ isResolved: true });
        if (!resolved) {
          if (canApplyNullCart(epochAtStart)) {
            clearFreshestFetcherCart();
            useCartStore.setState({ serverCart: null });
          }
          return;
        }
        const current = useCartStore.getState().serverCart;
        if (
          getTimestampMs(resolved.updatedAt) >=
          getTimestampMs(current?.updatedAt)
        ) {
          useCartStore.setState({ serverCart: resolved });
        }
      })
      .catch(() => {
        // Keep the freshest known cart when the deferred loader fails.
        if (active) {
          useCartStore.setState({ isResolved: true });
        }
      });

    return () => {
      active = false;
    };
  }, [initialCart]);

  const activeLineIds = new Set([
    ...pendingLineUpdates.keys(),
    ...lineUpdatesInFlight.keys(),
  ]);
  const groupedMembers = new Set(
    [...lineRemovalGroups].flatMap(([leader, ids]) =>
      ids.filter((id) => id !== leader),
    ),
  );
  return (
    <>
      {[...addFetcherKeys.current].map(([token, fetcherKey]) => (
        <CartAddResult key={token} token={token} fetcherKey={fetcherKey} />
      ))}
      {[...activeLineIds].map((lineId) => (
        <CartLineQuantityMutation key={lineId} lineId={lineId} />
      ))}
      {[...pendingLineRemovals]
        .filter((lineId) => !groupedMembers.has(lineId))
        .map((lineId) => (
          <CartLineRemovalMutation
            key={lineId}
            lineId={lineId}
            members={lineRemovalGroups.get(lineId)}
          />
        ))}
    </>
  );
}

function CartLineRemovalMutation({
  lineId,
  members,
}: {
  lineId: string;
  members?: string[];
}) {
  const cartRoute = usePrefixPathWithLocale("/cart");
  const fetcher = useFetcher<CartMutationResponse>({
    key: `cart-line-remove:${lineId}`,
  });
  const submit = fetcher.submit;
  const submitted = useRef(false);
  useCartFetcherSync(fetcher);

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data && submitted.current) {
      submitted.current = false;
      useCartStore.getState().settleLineRemoval(lineId, fetcher.data);
    }
  }, [fetcher.data, fetcher.state, lineId]);

  useEffect(() => {
    if (fetcher.state !== "idle" || submitted.current) {
      return;
    }
    submitted.current = true;
    const formData = new FormData();
    formData.set(
      CartForm.INPUT_NAME,
      JSON.stringify({
        action: CartForm.ACTIONS.LinesRemove,
        inputs: { lineIds: members ?? [lineId] },
      }),
    );
    submit(formData, { action: cartRoute, method: "post" }).catch(() => {
      submitted.current = false;
      useCartStore.getState().settleLineRemoval(lineId, {
        errors: [{ message: CART_ERROR_KEYS.removeLine }],
      });
    });
  }, [cartRoute, fetcher.state, lineId, members, submit]);

  return null;
}

function CartLineQuantityMutation({ lineId }: { lineId: string }) {
  const cartRoute = usePrefixPathWithLocale("/cart");
  const fetcher = useFetcher<CartMutationResponse>({
    key: `${QUANTITY_FETCHER_PREFIX}${lineId}`,
  });
  const submit = fetcher.submit;
  const handledResponse = useRef<unknown>(undefined);
  const pendingQuantity = useCartStore((state) =>
    state.pendingLineUpdates.get(lineId),
  );
  const submittedQuantity = useCartStore((state) =>
    state.lineUpdatesInFlight.get(lineId),
  );
  useCartFetcherSync(fetcher);

  useEffect(() => {
    if (
      fetcher.state === "idle" &&
      fetcher.data &&
      handledResponse.current !== fetcher.data &&
      submittedQuantity !== undefined
    ) {
      handledResponse.current = fetcher.data;
      useCartStore
        .getState()
        .settleLineUpdate(lineId, submittedQuantity, fetcher.data);
    }
  }, [fetcher.data, fetcher.state, lineId, submittedQuantity]);

  useEffect(() => {
    if (
      pendingQuantity === undefined ||
      submittedQuantity !== undefined ||
      fetcher.state !== "idle"
    ) {
      return;
    }
    const quantity = useCartStore.getState().claimLineUpdate(lineId);
    if (quantity === null) {
      return;
    }
    handledResponse.current = fetcher.data;
    const formData = new FormData();
    formData.set(
      CartForm.INPUT_NAME,
      JSON.stringify({
        action: CartForm.ACTIONS.LinesUpdate,
        inputs: { lines: [{ id: lineId, quantity }] },
      }),
    );
    submit(formData, { action: cartRoute, method: "post" }).catch(() => {
      useCartStore.getState().settleLineUpdate(lineId, quantity, {
        errors: [{ message: CART_ERROR_KEYS.updateQuantity }],
      });
    });
  }, [
    cartRoute,
    fetcher.data,
    fetcher.state,
    lineId,
    pendingQuantity,
    submit,
    submittedQuantity,
  ]);

  return null;
}

export function CartResponseSync({ fetcher }: { fetcher: Fetcher<unknown> }) {
  useCartFetcherSync(fetcher);
  return null;
}
