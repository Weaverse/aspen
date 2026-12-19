import { HeartIcon } from "@phosphor-icons/react";
import { useRouteLoaderData } from "react-router";
import { PRIMARY_ACTION_DESKTOP_HOVER } from "~/components/button";
import Link from "~/components/link";
import {
  useThemivoTranslation,
  useThemivoWishlistAppearance,
} from "~/hooks/use-themivo-translation";
import type { RootLoader } from "~/root";
import { cn } from "~/utils/cn";
import type { hydrateThemivoItems } from "~/utils/themivo-products.server";
import {
  productsWithMultipleWishlistVariants,
  WishlistPageItem,
} from "./themivo-wishlist-page-item";
import {
  wishlistControl,
  wishlistPageColumns,
  wishlistPageItems,
  wishlistSectionHeading,
} from "./themivo-wishlist-page-styles";
import {
  useWishlistItemOrder,
  wishlistItemKey,
} from "./use-wishlist-item-order";
import { useWishlistLayout } from "./use-wishlist-layout";
import { WishlistEmptyImage } from "./wishlist-empty-image";
import { WishlistLayoutSwitch } from "./wishlist-layout-switch";
import { useWishlistInventoryPolicies } from "./wishlist-cart-lines";

type Item = Awaited<ReturnType<typeof hydrateThemivoItems>>[number];

export function ThemivoWishlistItems({ items }: { items: Item[] }) {
  const t = useThemivoTranslation();
  const appearance = useRouteLoaderData<RootLoader>("root")?.themivoAppearance;
  const useThemivoAppearance = useThemivoWishlistAppearance();
  const emptyAppearance = useThemivoAppearance ? appearance : null;
  const allowSwitch = appearance?.allowLayoutSwitch === true;
  const { layout, chooseLayout } = useWishlistLayout(
    appearance?.wishlistLayout ?? "list",
    allowSwitch,
  );
  useWishlistInventoryPolicies(items);
  const orderedItems = useWishlistItemOrder(items);
  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-3 pt-10 text-center">
        {(!useThemivoAppearance || emptyAppearance?.emptyShowIcon) && (
          <WishlistEmptyImage
            key={emptyAppearance?.emptyImageUrl}
            src={emptyAppearance?.emptyImageUrl}
            fallback={<HeartIcon size={36} aria-hidden="true" />}
          />
        )}
        <h2 className={wishlistSectionHeading}>{t("wishlist.empty")}</h2>
        {(!useThemivoAppearance || emptyAppearance?.emptyShowButton) && (
          <Link
            to={emptyAppearance?.emptyButtonPath ?? "/collections/all"}
            variant="primary"
            className={cn(
              wishlistControl,
              "mt-5",
              PRIMARY_ACTION_DESKTOP_HOVER,
            )}
          >
            {t("wishlist.continueShopping")}
          </Link>
        )}
      </div>
    );
  }
  const productsWithVariants = productsWithMultipleWishlistVariants(items);
  return (
    <div className="flex min-w-0 flex-col gap-7 lg:gap-9">
      {allowSwitch && (
        <div className="flex justify-end">
          <WishlistLayoutSwitch layout={layout} onChange={chooseLayout} />
        </div>
      )}
      <ul
        data-wishlist-layout={layout}
        className={cn(wishlistPageItems, wishlistPageColumns[layout])}
      >
        {orderedItems.map((item) => (
          <WishlistPageItem
            key={wishlistItemKey(item)}
            item={item}
            layout={layout}
            distinguishVariant={productsWithVariants.has(item.productId)}
          />
        ))}
      </ul>
    </div>
  );
}
