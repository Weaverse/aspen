import {
  CaretDownIcon,
  CheckIcon,
  DotsThreeVerticalIcon,
} from "@phosphor-icons/react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import type { ReactNode } from "react";
import { useRouteLoaderData } from "react-router";
import { Button, variants } from "~/components/button";
import { TransferCartItem } from "~/components/cart/cart-saved-for-later";
import Link from "~/components/link";
import { AddToCartButton } from "~/components/product/add-to-cart-button";
import { SwatchPreview } from "~/components/product/swatch";
import { VariantPrices } from "~/components/product/variant-prices";
import { Image } from "~/components/shopify-image";
import { useThemivoTranslation } from "~/hooks/use-themivo-translation";
import type { RootLoader } from "~/root";
import type { loader } from "~/routes/($locale).wishlist";
import { MEDIA_DESKTOP, MEDIA_FROM_TABLET } from "~/utils/breakpoints";
import { cn } from "~/utils/cn";
import { wishlistControl as control } from "./themivo-wishlist-page-styles";

type Item = Awaited<ReturnType<typeof loader>>["items"][number];
export type Destination = { id: string; name: string; count: number };

const menuContent =
  "z-50 max-h-(--radix-dropdown-menu-content-available-height) max-w-(--radix-dropdown-menu-content-available-width) overflow-y-auto rounded-(--radius-md) border border-line bg-background p-6 text-body text-sm";
const menuItem =
  "cursor-pointer rounded-(--radius-xs) uppercase outline-none data-highlighted:underline";
const purchaseContainer = "min-w-0 flex-1 lg:col-span-2";
const purchaseButton = cn(
  control,
  "w-full whitespace-normal py-4! max-md:px-2!",
);
const gridImageSizes = `${MEDIA_DESKTOP} 25vw, ${MEDIA_FROM_TABLET} 33vw, 50vw`;
const listImageSizes = `${MEDIA_DESKTOP} 168px, 50vw`;

function ItemMenu({
  children,
  disabled,
  grid,
}: {
  children: ReactNode;
  disabled: boolean;
  grid: boolean;
}) {
  const t = useThemivoTranslation();
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button
          variant="outline"
          animate={false}
          className={cn("size-13 p-0", grid && "border-line")}
          aria-label={t("wishlist.listOptions")}
          disabled={disabled}
        >
          <DotsThreeVerticalIcon className={grid ? "size-5" : "size-4"} />
        </Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          className={cn(menuContent, "flex flex-col gap-3")}
        >
          {children}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function DestinationMenu({
  destinations,
  disabled,
  move,
  children,
}: {
  destinations: Destination[];
  disabled?: boolean;
  move: (id: string) => void;
  children: ReactNode;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button
          variant="outline"
          animate={false}
          className={control}
          disabled={disabled}
        >
          {children}
        </Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          className={cn(menuContent, "flex min-w-44 flex-col gap-3")}
        >
          {destinations.map((dest) => (
            <Menu.Item
              key={dest.id}
              className={menuItem}
              onSelect={() => move(dest.id)}
            >
              {dest.name} ({dest.count})
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

function MoveSubmenu({
  destinations,
  move,
}: {
  destinations: Destination[];
  move: (id: string) => void;
}) {
  const t = useThemivoTranslation();
  return (
    <Menu.Sub>
      <Menu.SubTrigger className={menuItem}>
        {t("wishlist.moveTo")}
      </Menu.SubTrigger>
      <Menu.SubContent
        sideOffset={8}
        className={cn(menuContent, "flex flex-col gap-3")}
      >
        {destinations.map((dest) => (
          <Menu.Item
            key={dest.id}
            className={menuItem}
            onSelect={() => move(dest.id)}
          >
            {dest.name} ({dest.count})
          </Menu.Item>
        ))}
      </Menu.SubContent>
    </Menu.Sub>
  );
}

export function WishlistPageItem({
  item,
  layout,
  saved,
  selection,
  onSelect,
  destinations,
  moveSaved,
  actions,
  busy,
}: {
  item: Item;
  layout: "grid" | "list";
  saved: boolean;
  selection?: boolean;
  onSelect: () => void;
  destinations: Destination[];
  moveSaved?: (id: string) => void;
  actions?: {
    move: (id: string) => void;
    remove: () => void;
    select: () => void;
    selectAll: () => void;
  };
  busy: boolean;
}) {
  const t = useThemivoTranslation();
  const appearance = useRouteLoaderData<RootLoader>("root")?.themivoAppearance;
  const options = new URLSearchParams(
    item.selectedOptions?.map(({ name, value }) => [name, value]),
  );
  const href = `/products/${item.handle}${options.size ? `?${options}` : ""}`;
  const list = layout === "list";
  const hasSwatches = item.swatches.length > 0;
  const fields = { productId: item.productId, variantId: item.variantId };
  const canPurchase = Boolean(item.merchandiseId && (!saved || item.variantId));
  const purchaseLabel = canPurchase
    ? t("wishlist.itemAddToCart", undefined, "wishlist.addToBag")
    : t("product.soldOut");
  const savedPurchaseContainer = cn(
    purchaseContainer,
    list && (!moveSaved || destinations.length === 0) && "lg:col-span-1",
  );
  const viewProduct = (
    <Link
      to={href}
      variant="secondary"
      className={cn(
        purchaseButton,
        saved ? savedPurchaseContainer : purchaseContainer,
      )}
    >
      {t("wishlist.viewProduct")}
    </Link>
  );
  return (
    <li
      className={cn(
        "min-w-0",
        list
          ? "grid grid-rows-[auto_1fr_auto] gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,2fr)] lg:grid-rows-1 lg:items-center lg:gap-6"
          : cn("flex flex-col gap-5 px-px", hasSwatches && "self-start"),
      )}
    >
      <div className="relative aspect-square overflow-hidden rounded-(--radius-md) bg-(--color-background-subtle)">
        <Link
          to={href}
          aria-label={item.title}
          className="group block size-full"
        >
          {item.image && (
            <Image
              data={item.image}
              width={600}
              height={600}
              sizes={list ? listImageSizes : gridImageSizes}
              alt={item.image.altText ?? item.title}
              loading="lazy"
              className="size-full object-cover transition-transform hover:scale-105 motion-reduce:transition-none"
            />
          )}
        </Link>
        {selection !== undefined && (
          <button
            type="button"
            aria-pressed={selection}
            disabled={busy}
            aria-label={t("wishlist.selectItem", { product: item.title })}
            className={cn(
              "absolute top-2.5 grid size-5 place-items-center rounded-full bg-(--btn-primary-bg) text-(--btn-primary-text) focus-visible:outline-2 focus-visible:outline-offset-2",
              list ? "end-2.5 lg:start-2.5 lg:end-auto" : "end-2.5",
            )}
            onClick={onSelect}
          >
            {selection && <CheckIcon size={12} />}
          </button>
        )}
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-col text-sm",
          list ? "gap-2" : "gap-3 font-dm-sans tracking-[0.02em]",
        )}
      >
        {hasSwatches && (
          <ul
            className={cn(
              "flex flex-wrap items-center",
              list ? "gap-1" : "gap-2",
            )}
          >
            {item.swatches.map(({ name, value, color, image, selected }) => (
              <li key={`${name}:${value}`} aria-label={value} title={value}>
                <SwatchPreview
                  size="small"
                  selected={selected}
                  color={color ?? undefined}
                  image={image ?? undefined}
                />
              </li>
            ))}
          </ul>
        )}
        <Link
          to={href}
          className={cn(
            "wrap-anywhere font-semibold uppercase",
            !list &&
              "block text-start leading-(--body-base-line-height) text-body",
          )}
        >
          {item.title}
        </Link>
        {appearance?.showPrice !== false && item.price && (
          <VariantPrices
            variant={{ price: item.price, compareAtPrice: item.compareAtPrice }}
            spacedCurrency
            className={cn(
              "flex-wrap",
              list ? "gap-2" : "gap-2.5 font-normal leading-none text-body",
            )}
            compareAtPriceClassName={
              list
                ? "text-(--color-compare-price-text) line-through"
                : "text-(--color-text-light) line-through decoration-solid decoration-from-font [text-decoration-skip-ink:none] [text-underline-position:from-font]"
            }
          />
        )}
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-wrap items-start gap-2",
          list ? "lg:grid lg:grid-cols-[minmax(0,1fr)_auto]" : "mt-auto",
        )}
      >
        {saved ? (
          <>
            {item.needsSellingPlanSelection ? (
              viewProduct
            ) : (
              <TransferCartItem
                intent="restore"
                fields={fields}
                disabled={busy || !canPurchase}
                className={savedPurchaseContainer}
                buttonClassName={cn(
                  variants({ variant: "secondary" }),
                  purchaseButton,
                  "no-underline",
                )}
              >
                {purchaseLabel}
              </TransferCartItem>
            )}
            {list && moveSaved && destinations.length > 0 && (
              <div className="hidden lg:block">
                <DestinationMenu
                  destinations={destinations}
                  move={moveSaved}
                  disabled={busy}
                >
                  {t("wishlist.moveShort")} <CaretDownIcon size={14} />
                </DestinationMenu>
              </div>
            )}
            <TransferCartItem
              intent="discard"
              fields={fields}
              disabled={busy}
              className={list ? "lg:col-start-2" : undefined}
              renderTrigger={({ disabled, submit }) => (
                <ItemMenu disabled={disabled} grid={!list}>
                  <Menu.Item className={menuItem} onSelect={submit}>
                    {t("wishlist.deleteSelected")}
                  </Menu.Item>
                  {moveSaved && destinations.length > 0 && (
                    <MoveSubmenu destinations={destinations} move={moveSaved} />
                  )}
                </ItemMenu>
              )}
            />
          </>
        ) : (
          <>
            {appearance?.showAddToCart !== false &&
              (item.needsSellingPlanSelection ? (
                viewProduct
              ) : (
                <AddToCartButton
                  lines={
                    item.merchandiseId
                      ? [
                          {
                            merchandiseId: item.merchandiseId,
                            quantity: item.quantity,
                          },
                        ]
                      : []
                  }
                  width="auto"
                  containerClassName={purchaseContainer}
                  className={cn(
                    purchaseButton,
                    "bg-(--btn-secondary-bg) text-(--btn-secondary-text) hover:bg-(--btn-secondary-bg-hover) hover:text-(--btn-secondary-text-hover)",
                  )}
                  disabled={!item.merchandiseId || busy}
                  cartOpenTiming="success"
                >
                  {purchaseLabel}
                </AddToCartButton>
              ))}
            {actions && list && destinations.length > 0 && (
              <div className="hidden lg:block">
                <DestinationMenu
                  destinations={destinations}
                  move={actions.move}
                  disabled={busy}
                >
                  {t("wishlist.moveShort")} <CaretDownIcon size={14} />
                </DestinationMenu>
              </div>
            )}
            {actions && (
              <ItemMenu disabled={busy} grid={!list}>
                <Menu.Item className={menuItem} onSelect={actions.remove}>
                  {t("wishlist.deleteSelected")}
                </Menu.Item>
                {destinations.length > 0 && (
                  <MoveSubmenu
                    destinations={destinations}
                    move={actions.move}
                  />
                )}
                <Menu.Item className={menuItem} onSelect={actions.select}>
                  {t("wishlist.selectMultiple")}
                </Menu.Item>
                <Menu.Item className={menuItem} onSelect={actions.selectAll}>
                  {t("wishlist.selectAll")}
                </Menu.Item>
              </ItemMenu>
            )}
          </>
        )}
      </div>
    </li>
  );
}
