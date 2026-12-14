import { type ReactNode, useEffect, useRef } from "react";
import {
  useFetcher,
  useFetchers,
  useLocation,
  useRouteLoaderData,
} from "react-router";
import { type ButtonProps, variants } from "~/components/button";
import Link from "~/components/link";
import { useWishlist } from "~/components/wishlist/wishlist-provider";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import { useThemivoTranslation } from "~/hooks/use-themivo-translation";
import type { RootLoader } from "~/root";
import type { action } from "~/routes/($locale).api.wishlist.saved-cart";
import { canSaveCartLineForLater } from "~/types/wishlist";
import { cn } from "~/utils/cn";
import { useCartFetcherSync } from "./cart-sync";
import type { CartLine } from "./cart-types";

const PATH = "/api/wishlist/saved-cart";

function useSavedForLater() {
  const root = useRouteLoaderData<RootLoader>("root");
  return (
    root?.themivoAppearance?.saveForLater === true && !root.themivoScriptShop
  );
}

export function SaveCartLineForLater({
  line,
  grouped = false,
  className,
}: {
  line: CartLine;
  grouped?: boolean;
  className?: string;
}) {
  const enabled = useSavedForLater();
  const { isHidden, isLoading } = useWishlist();
  if (
    !enabled ||
    isHidden(line.merchandise.product.id) ||
    !canSaveCartLineForLater(line)
  ) {
    return null;
  }
  return (
    <TransferCartItem
      intent="save"
      fields={
        grouped
          ? {
              lineId: line.id,
              variantId: line.merchandise.id,
              cartQuantity: String(line.quantity),
            }
          : { lineId: line.id }
      }
      disabled={isLoading || line.isOptimistic}
      className={className}
    />
  );
}

const TRANSFER_LABELS = {
  save: "wishlist.saveForLater",
  restore: "wishlist.moveToCart",
  discard: "wishlist.removeItem",
};

export function useSavedCartTransferPending(
  matches?: (formData: FormData) => boolean,
) {
  const path = usePrefixPathWithLocale(PATH);
  return useFetchers().some(
    ({ formAction, formData, state }) =>
      state !== "idle" &&
      formAction === path &&
      (!matches || (formData && matches(formData))),
  );
}

export function TransferCartItem({
  intent,
  fields,
  disabled,
  className,
  buttonVariant,
  buttonClassName,
  children,
  renderTrigger,
  onRestored,
}: {
  intent: "save" | "restore" | "discard";
  fields: Record<string, string> | Record<string, string>[];
  disabled?: boolean;
  className?: string;
  buttonVariant?: ButtonProps["variant"];
  buttonClassName?: string;
  children?: ReactNode;
  onRestored?: () => void;
  renderTrigger?: (props: {
    disabled: boolean;
    submit: () => void;
  }) => ReactNode;
}) {
  const t = useThemivoTranslation({ respectAppearance: intent === "save" });
  const path = usePrefixPathWithLocale(PATH);
  const login = usePrefixPathWithLocale("/account/login");
  const location = useLocation();
  const fetcher = useFetcher<typeof action>();
  const formRef = useRef<HTMLFormElement>(null);
  const transferPending = useSavedCartTransferPending();
  const isDisabled = Boolean(
    disabled || transferPending || fetcher.state !== "idle",
  );
  useCartFetcherSync(fetcher);
  const error =
    fetcher.data && "wishlistError" in fetcher.data
      ? fetcher.data.wishlistError
      : undefined;
  const handledRestore = useRef<typeof fetcher.data>(undefined);
  useEffect(() => {
    const result = fetcher.data;
    if (
      intent === "restore" &&
      // The saved row can disappear when loaders finish revalidating.
      fetcher.state !== "submitting" &&
      result &&
      result !== handledRestore.current &&
      "cart" in result &&
      result.cart &&
      !("wishlistError" in result)
    ) {
      handledRestore.current = result;
      onRestored?.();
    }
  }, [fetcher.data, fetcher.state, intent, onRestored]);
  const retrySave =
    intent === "save" &&
    fetcher.data &&
    "retrySave" in fetcher.data &&
    fetcher.data.retrySave;

  return (
    <fetcher.Form
      ref={formRef}
      method="post"
      action={path}
      className={cn("flex flex-col items-start gap-1", className)}
    >
      <input type="hidden" name="intent" value={intent} />
      {(Array.isArray(fields) ? fields : [fields]).map((item, index) =>
        Object.entries(item).map(([name, value]) => (
          <input
            key={`${index}:${name}`}
            type="hidden"
            name={name}
            value={value}
          />
        )),
      )}
      {renderTrigger ? (
        renderTrigger({
          disabled: isDisabled,
          submit: () => {
            if (!isDisabled) {
              formRef.current?.requestSubmit();
            }
          },
        })
      ) : (
        <button
          type="submit"
          className={cn(
            buttonVariant
              ? variants({ variant: buttonVariant })
              : "underline disabled:opacity-50",
            intent === "save" &&
              "max-w-full wrap-anywhere font-open-sans font-normal text-[12px] leading-none tracking-[0.24px] text-body not-italic decoration-solid decoration-auto underline-offset-auto [text-decoration-skip-ink:none] [text-underline-position:from-font] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-body",
            !buttonVariant && intent !== "save" && "text-sm",
            buttonClassName,
          )}
          disabled={isDisabled}
        >
          {children ??
            t(retrySave ? "system.tryAgain" : TRANSFER_LABELS[intent])}
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm">
          {t(error)}
        </p>
      )}
      {error === "wishlist.loginRequired" && (
        <Link
          reloadDocument
          to={`${login}?return_to=${encodeURIComponent(location.pathname + location.search)}`}
        >
          {t("wishlist.signIn")}
        </Link>
      )}
    </fetcher.Form>
  );
}
