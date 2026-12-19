import { useLocale } from "~/hooks/use-locale";
import { customerAccountLoginPath } from "~/utils/customer-account";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFetcher, useLocation, useRouteLoaderData } from "react-router";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import { useThemivoTranslation } from "~/hooks/use-themivo-translation";
import type { RootLoader } from "~/root";
import type { WishlistApiResponse } from "~/types/wishlist";
import { cn } from "~/utils/cn";

type WishlistContextValue = {
  authenticated: boolean;
  error?: string;
  isLoading: boolean;
  isUpdating: (
    productId: string,
    variantId?: string,
    defaultVariantId?: string,
  ) => boolean;
  isWishlisted: (
    productId: string,
    variantId?: string,
    defaultVariantId?: string,
  ) => boolean;
  setupRequired: boolean;
  themivo: boolean;
  count: number;
  isHidden: (productId: string) => boolean;
  toggle: (
    productId: string,
    variantId?: string,
    defaultVariantId?: string,
  ) => void;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({
  children,
  initialWishlist,
}: {
  children: React.ReactNode;
  initialWishlist: Promise<WishlistApiResponse> | WishlistApiResponse;
}) {
  const t = useThemivoTranslation({ respectAppearance: false });
  const root = useRouteLoaderData<RootLoader>("root");
  const guestEnabled = root?.themivoAppearance?.guestWishlist !== false;
  const toastPosition = root?.themivoScriptShop
    ? null
    : root?.themivoAppearance?.toastPosition;
  const [toast, setToast] = useState<{ saved: boolean }>();
  const apiPath = usePrefixPathWithLocale("/api/wishlist");
  const locale = useLocale();
  const fetcher = useFetcher<WishlistApiResponse>({ key: "account-wishlist" });
  const location = useLocation();
  const pendingProductId = useRef<string | null>(null);
  const previousProductIds = useRef<Set<string> | null>(null);
  const lastResponse = useRef<WishlistApiResponse | undefined>(undefined);
  const [acceptsGuests, setAcceptsGuests] = useState(false);
  const themivo = root?.usesThemivo === true;
  const [hiddenProductIds, setHiddenProductIds] = useState<Set<string> | null>(
    null,
  );
  const [authenticated, setAuthenticated] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [productIds, setProductIds] = useState<Set<string>>(() => new Set());
  const [savedVariantIds, setSavedVariantIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [savedProductCount, setSavedProductCount] = useState<number>();
  const [updatingProductId, setUpdatingProductId] = useState<string | null>(
    null,
  );
  const [error, setError] = useState<string>();
  const [setupRequired, setSetupRequired] = useState(false);

  useEffect(() => {
    let active = true;

    setHasLoaded(false);
    Promise.resolve(initialWishlist)
      .then((wishlist) => {
        if (!active) {
          return;
        }

        setAcceptsGuests(Boolean(wishlist.acceptsGuests));
        if (!wishlist.error || !wishlist.themivo) {
          setAuthenticated(wishlist.authenticated);
          setProductIds(new Set(wishlist.productIds));
          setSavedProductCount(wishlist.savedProductCount);
          setSavedVariantIds(new Set(wishlist.savedVariantIds));
        }
        if (!wishlist.themivo) {
          setHiddenProductIds(null);
        } else if (wishlist.hiddenProductIds) {
          setHiddenProductIds(new Set(wishlist.hiddenProductIds));
        }
        setError(wishlist.error);
        setSetupRequired(Boolean(wishlist.setupRequired));
        setHasLoaded(true);
      })
      .catch((reason: unknown) => {
        if (!active) {
          return;
        }

        setError(
          reason instanceof Error
            ? reason.message
            : "errors.wishlistUnavailable",
        );
        setHasLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [initialWishlist]);

  useEffect(() => {
    if (!fetcher.data || lastResponse.current === fetcher.data) {
      return;
    }

    lastResponse.current = fetcher.data;
    const attemptedToggle = pendingProductId.current;
    if (!fetcher.data.error) {
      setAuthenticated(fetcher.data.authenticated);
      setProductIds(new Set(fetcher.data.productIds));
      setSavedProductCount(fetcher.data.savedProductCount);
      setSavedVariantIds(new Set(fetcher.data.savedVariantIds));
      if (attemptedToggle && toastPosition) {
        setToast({
          saved:
            fetcher.data.savedVariantIds?.includes(attemptedToggle) ||
            fetcher.data.productIds.includes(attemptedToggle),
        });
      }
    } else if (previousProductIds.current) {
      setProductIds(previousProductIds.current);
    }
    previousProductIds.current = null;
    setError(fetcher.data.error);
    setSetupRequired(Boolean(fetcher.data.setupRequired));
    setHasLoaded(true);
    setUpdatingProductId(null);
    pendingProductId.current = null;

    if (
      attemptedToggle &&
      (fetcher.data.loginRequired ||
        (!fetcher.data.acceptsGuests && !fetcher.data.authenticated))
    ) {
      const returnTo = `${location.pathname}${location.search}`;
      window.location.assign(customerAccountLoginPath(returnTo, locale));
    }
  }, [fetcher.data, location.pathname, location.search, locale, toastPosition]);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timeout = setTimeout(() => setToast(undefined), 3000);
    return () => clearTimeout(timeout);
  }, [toast]);

  const perVariant = themivo
    ? root?.themivoAppearance?.productPerVariant
    : false;
  // Match the stored key before applying the current setting to a new heart.
  const resolveHeart = useCallback(
    (productId: string, variantId?: string, defaultVariantId?: string) => {
      if (themivo && variantId && savedVariantIds.has(variantId)) {
        return { saved: true, variant: variantId };
      }
      const saved =
        productIds.has(productId) &&
        (!variantId || perVariant === false || variantId === defaultVariantId);
      return {
        saved,
        variant: !saved && perVariant !== false ? variantId : undefined,
      };
    },
    [perVariant, productIds, savedVariantIds, themivo],
  );

  const toggle = useCallback(
    (productId: string, variantId?: string, defaultVariantId?: string) => {
      if (
        !hasLoaded ||
        pendingProductId.current ||
        fetcher.state !== "idle" ||
        (themivo && !hiddenProductIds) ||
        hiddenProductIds?.has(productId)
      ) {
        return;
      }

      if (!authenticated && (!acceptsGuests || (themivo && !guestEnabled))) {
        const returnTo = `${location.pathname}${location.search}`;
        window.location.assign(customerAccountLoginPath(returnTo, locale));
        return;
      }

      const { saved: isSaved, variant } = resolveHeart(
        productId,
        variantId,
        defaultVariantId,
      );
      const resolveVariant =
        perVariant === undefined || (perVariant && !variant);
      if (!themivo) {
        previousProductIds.current = productIds;
        const nextIds = new Set(productIds);
        if (isSaved) {
          nextIds.delete(productId);
        } else {
          nextIds.add(productId);
        }
        setProductIds(nextIds);
      }

      pendingProductId.current = variant ?? productId;
      setUpdatingProductId(variant ?? productId);
      setError(undefined);
      fetcher.submit(
        {
          productId,
          ...(variant && { variantId: variant }),
          ...(!isSaved && resolveVariant && { resolveVariant: "true" }),
          intent: isSaved ? "remove" : "add",
        },
        { method: "POST", action: apiPath },
      );
    },
    [
      acceptsGuests,
      apiPath,
      authenticated,
      fetcher,
      guestEnabled,
      hasLoaded,
      hiddenProductIds,
      location.pathname,
      location.search,
      locale,
      perVariant,
      productIds,
      resolveHeart,
      themivo,
    ],
  );

  const value = useMemo<WishlistContextValue>(
    () => ({
      authenticated,
      themivo,
      count: savedProductCount ?? productIds.size,
      isHidden: (productId) =>
        themivo && (!hiddenProductIds || hiddenProductIds.has(productId)),
      error,
      isLoading: !hasLoaded,
      isUpdating: (productId, variantId, defaultVariantId) =>
        updatingProductId ===
        (resolveHeart(productId, variantId, defaultVariantId).variant ??
          productId),
      isWishlisted: (productId, variantId, defaultVariantId) =>
        resolveHeart(productId, variantId, defaultVariantId).saved,
      setupRequired,
      toggle,
    }),
    [
      authenticated,
      error,
      hasLoaded,
      hiddenProductIds,
      productIds,
      savedProductCount,
      resolveHeart,
      setupRequired,
      themivo,
      toggle,
      updatingProductId,
    ],
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
      <p
        role="status"
        className={cn(
          "pointer-events-none fixed inset-x-4 z-50 mx-auto w-fit rounded-lg border border-line-subtle bg-background px-4 py-3 text-body shadow-lg",
          toastPosition === "top" ? "top-4" : "bottom-4",
          (!toast || !toastPosition) && "sr-only",
        )}
      >
        {toast && toastPosition
          ? t(toast.saved ? "wishlist.savedToast" : "wishlist.removedToast")
          : ""}
      </p>
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within WishlistProvider");
  }
  return context;
}
