import {
  BagIcon,
  CaretDownIcon,
  CheckIcon,
  DotsThreeVerticalIcon,
} from "@phosphor-icons/react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { type ComponentProps, type ReactNode, useState } from "react";
import { useRouteLoaderData } from "react-router";
import { Button } from "~/components/button";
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
import {
  wishlistBodyActionText,
  wishlistControl as control,
  wishlistTextOpticalSize,
} from "./themivo-wishlist-page-styles";

type Item = Awaited<ReturnType<typeof loader>>["items"][number];

export function productsWithMultipleWishlistVariants(items: Item[]) {
  const firstVariantByProduct = new Map<string, string>();
  const multiple = new Set<string>();
  for (const { productId, variantId, merchandiseId } of items) {
    const variant = variantId || merchandiseId;
    if (!variant) {
      continue;
    }
    const firstVariant = firstVariantByProduct.get(productId);
    if (firstVariant && firstVariant !== variant) {
      multiple.add(productId);
    } else {
      firstVariantByProduct.set(productId, variant);
    }
  }
  return multiple;
}
export type Destination = { id: string; name: string; count: number };
type ItemMenuName = "move" | "options";
type MenuState = Pick<
  ComponentProps<typeof Menu.Root>,
  "modal" | "open" | "onOpenChange"
>;

const menuContent =
  "z-(--z-storefront-dialog-priority) max-h-(--radix-dropdown-menu-content-available-height) max-w-(--radix-dropdown-menu-content-available-width) overflow-y-auto rounded-(--radius-md) border border-line bg-background p-6 text-body text-sm";
const menuItem =
  "cursor-pointer rounded-(--radius-xs) uppercase outline-none data-highlighted:underline";
const purchaseContainer = "min-w-0 flex-1 lg:col-span-2";
const itemActionHeight = "h-13";
const purchaseButton = cn(
  control,
  "w-full whitespace-normal py-4! max-md:px-2!",
);
const popupPurchaseButton = cn(
  control,
  wishlistBodyActionText,
  "w-full px-6! max-md:px-2! md:max-lg:px-4!",
);
const listActionStyles: Record<
  "page" | "popup" | "drawer",
  Partial<Record<"row" | "purchase" | "move" | "options", string>> | undefined
> = {
  popup: {
    row: "max-md:gap-x-2.5",
    purchase: "max-md:px-3! max-md:text-[0.875rem] max-md:leading-none",
    move: `min-w-34.5 py-0 ${wishlistTextOpticalSize} max-md:w-26 max-md:min-w-0 max-md:px-4`,
    options: "max-md:w-13.5",
  },
  page: {
    row: "lg:gap-x-2.5",
    move: `w-full px-2 py-0 ${wishlistTextOpticalSize}`,
    options: "[&>svg]:size-3.5",
  },
  drawer: undefined,
};
const gridImageSizes = `${MEDIA_DESKTOP} 25vw, ${MEDIA_FROM_TABLET} 33vw, 50vw`;
const overlayListThumb = "grid-cols-[min(8.875rem,45%)_minmax(0,1fr)]";
const listImageSizes = `${MEDIA_DESKTOP} 168px, 50vw`;

function ItemMenu({
  children,
  disabled,
  grid,
  portalContainer,
  menuState,
  triggerClassName,
}: {
  children: ReactNode;
  disabled: boolean;
  grid: boolean;
  portalContainer?: HTMLElement | null;
  menuState: MenuState;
  triggerClassName?: string;
}) {
  const t = useThemivoTranslation();
  return (
    <Menu.Root {...menuState}>
      <Menu.Trigger asChild>
        <Button
          variant="outline"
          animate={false}
          className={cn(
            itemActionHeight,
            "w-13 p-0",
            grid && "border-line",
            triggerClassName,
          )}
          aria-label={t("wishlist.listOptions")}
          disabled={disabled}
        >
          <DotsThreeVerticalIcon className={grid ? "size-5" : "size-4"} />
        </Button>
      </Menu.Trigger>
      <Menu.Portal container={portalContainer}>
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
  triggerClassName,
  portalContainer,
  menuState,
}: {
  destinations: Destination[];
  disabled?: boolean;
  move: (id: string) => void;
  children: ReactNode;
  triggerClassName?: string;
  portalContainer?: HTMLElement | null;
  menuState?: MenuState;
}) {
  return (
    <Menu.Root {...menuState}>
      <Menu.Trigger asChild>
        <Button
          variant="outline"
          animate={false}
          className={cn(control, triggerClassName)}
          disabled={disabled}
        >
          {children}
        </Button>
      </Menu.Trigger>
      <Menu.Portal container={portalContainer}>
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
  portalContainer,
}: {
  destinations: Destination[];
  move: (id: string) => void;
  portalContainer?: HTMLElement | null;
}) {
  const t = useThemivoTranslation();
  return (
    <Menu.Sub>
      <Menu.SubTrigger className={menuItem}>
        {t("wishlist.moveTo")}
      </Menu.SubTrigger>
      <Menu.Portal container={portalContainer}>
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
      </Menu.Portal>
    </Menu.Sub>
  );
}

export function WishlistPageItem({
  item,
  layout,
  overlay,
  portalContainer,
  onAdded,
  saved = false,
  selection,
  onSelect,
  destinations = [],
  moveSaved,
  actions,
  busy = false,
  distinguishVariant = false,
}: {
  item: Item;
  layout: "grid" | "list";
  overlay?: "drawer" | "popup";
  portalContainer?: HTMLElement | null;
  onAdded?: () => void;
  saved?: boolean;
  selection?: boolean;
  onSelect?: () => void;
  destinations?: Destination[];
  moveSaved?: (id: string) => void;
  actions?: {
    move: (id: string) => void;
    remove: () => void;
    select: () => void;
    selectAll: () => void;
    selectAllLabel: string;
  };
  busy?: boolean;
  distinguishVariant?: boolean;
}) {
  const t = useThemivoTranslation();
  const appearance = useRouteLoaderData<RootLoader>("root")?.themivoAppearance;
  const [openMenu, setOpenMenu] = useState<ItemMenuName | null>(null);
  const selecting = selection !== undefined;
  // Forget open menus on entry so Cancel cannot reopen a card's dropdown.
  if (selecting && openMenu !== null) {
    setOpenMenu(null);
  }
  const options = new URLSearchParams(
    item.selectedOptions?.map(({ name, value }) => [name, value]),
  );
  const href = `/products/${item.handle}${options.size ? `?${options}` : ""}`;
  const list = layout === "list";
  const popupList = list && overlay === "popup";
  const listActions = list ? listActionStyles[overlay ?? "page"] : undefined;
  const hasSwatches = item.swatches.length > 0;
  const variantLabel = distinguishVariant
    ? item.selectedOptions
        ?.filter(
          ({ name, value }) =>
            name.toLowerCase() !== "title" &&
            !item.swatches.some(
              (swatch) =>
                swatch.selected &&
                swatch.name === name &&
                swatch.value === value,
            ),
        )
        .map(({ value }) => value)
        .join(" / ")
    : undefined;
  const fields = { productId: item.productId, variantId: item.variantId };
  const canPurchase = Boolean(item.merchandiseId);
  const usePopupPurchaseStyle = overlay === "popup" && canPurchase;
  const itemPurchaseButton = cn(
    usePopupPurchaseStyle
      ? cn(popupPurchaseButton, listActions?.purchase)
      : purchaseButton,
    itemActionHeight,
    "py-0!",
    overlay === "drawer" && (list || !canPurchase ? "md:px-1!" : "md:px-2!"),
    overlay === "drawer" && canPurchase && "text-body",
    overlay === "drawer" && !list && canPurchase && "md:gap-1",
    !canPurchase && "disabled:text-(--color-text-light) disabled:opacity-100!",
  );
  const purchaseLabel = canPurchase
    ? t("wishlist.addToBag")
    : t("product.soldOut");
  const mobileGridBagOnly = canPurchase && overlay && !list;
  const purchaseContent = (
    <>
      <span
        className={cn(
          "min-w-0 truncate",
          mobileGridBagOnly && "max-md:sr-only",
        )}
        title={purchaseLabel}
      >
        {purchaseLabel}
      </span>
      {(overlay || !list || !canPurchase) && (
        <BagIcon aria-hidden="true" size={14} className="shrink-0" />
      )}
    </>
  );
  const itemPurchaseContainer = overlay
    ? cn(
        "min-w-0 flex-1",
        popupList && "@min-wishlist-item-actions/wishlist:col-span-2",
        popupList && canPurchase && "max-md:min-w-34.5",
      )
    : purchaseContainer;
  const showMove = list && destinations.length > 0;
  const moveClassName = overlay ? "min-w-0" : "hidden lg:block";
  const savedPurchaseContainer = cn(
    itemPurchaseContainer,
    list &&
      (!moveSaved || destinations.length === 0) &&
      !overlay &&
      "lg:col-span-1",
  );
  const viewProduct = (
    <Link
      to={href}
      variant="secondary"
      className={cn(
        purchaseButton,
        saved ? savedPurchaseContainer : itemPurchaseContainer,
      )}
    >
      {t("wishlist.viewProduct")}
    </Link>
  );
  const productImage = item.image && (
    <Image
      data={item.image}
      width={600}
      height={600}
      sizes={
        overlay && list
          ? popupList
            ? `${MEDIA_FROM_TABLET} 168px, 142px`
            : "142px"
          : overlay === "drawer"
            ? "(max-width: 430px) 42vw, 195px"
            : list
              ? listImageSizes
              : gridImageSizes
      }
      alt={item.image.altText ?? item.title}
      loading="lazy"
      className="size-full object-cover transition-transform hover:scale-105 motion-reduce:transition-none"
    />
  );
  function itemMenuState(name: ItemMenuName): MenuState {
    return {
      modal: false,
      open: openMenu === name,
      onOpenChange: (open) =>
        setOpenMenu((current) =>
          open ? name : current === name ? null : current,
        ),
    };
  }

  function renderMoveControl(move?: (id: string) => void) {
    return (
      showMove &&
      move && (
        <div className={moveClassName}>
          <DestinationMenu
            destinations={destinations}
            move={move}
            disabled={busy}
            triggerClassName={listActions?.move}
            portalContainer={portalContainer}
            menuState={itemMenuState("move")}
          >
            <span className="min-w-0 truncate">{t("wishlist.moveShort")}</span>
            <CaretDownIcon size={14} aria-hidden="true" className="shrink-0" />
          </DestinationMenu>
        </div>
      )
    );
  }

  function renderItemActions() {
    return (
      <div
        inert={selecting}
        className={cn(
          "flex min-w-0 flex-wrap items-start gap-2",
          listActions?.row,
          list
            ? overlay
              ? cn(
                  "col-span-full",
                  popupList &&
                    "@min-wishlist-item-actions/wishlist:col-span-1 @min-wishlist-item-actions/wishlist:grid @min-wishlist-item-actions/wishlist:grid-cols-[minmax(0,1fr)_auto]",
                )
              : "lg:grid lg:grid-cols-[minmax(0,1fr)_auto]"
            : "mt-auto",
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
                onRestored={onAdded}
                className={savedPurchaseContainer}
                buttonVariant="secondary"
                buttonClassName={itemPurchaseButton}
              >
                {purchaseContent}
              </TransferCartItem>
            )}
            {renderMoveControl(moveSaved)}
            <TransferCartItem
              intent="discard"
              fields={fields}
              disabled={busy}
              className={list && !overlay ? "lg:col-start-2" : undefined}
              renderTrigger={({ disabled, submit }) => (
                <ItemMenu
                  disabled={disabled}
                  grid={!list}
                  portalContainer={portalContainer}
                  menuState={itemMenuState("options")}
                  triggerClassName={listActions?.options}
                >
                  <Menu.Item className={menuItem} onSelect={submit}>
                    {t("wishlist.deleteSelected")}
                  </Menu.Item>
                  {moveSaved && destinations.length > 0 && (
                    <MoveSubmenu
                      destinations={destinations}
                      move={moveSaved}
                      portalContainer={portalContainer}
                    />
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
                  variant="secondary"
                  containerClassName={itemPurchaseContainer}
                  className={itemPurchaseButton}
                  disabled={!item.merchandiseId || busy}
                  cartOpenTiming={onAdded ? "manual" : "success"}
                  onAdded={onAdded}
                >
                  {purchaseContent}
                </AddToCartButton>
              ))}
            {renderMoveControl(actions?.move)}
            {actions && (
              <ItemMenu
                disabled={busy}
                grid={!list}
                portalContainer={portalContainer}
                menuState={itemMenuState("options")}
                triggerClassName={listActions?.options}
              >
                <Menu.Item className={menuItem} onSelect={actions.remove}>
                  {t("wishlist.deleteSelected")}
                </Menu.Item>
                {destinations.length > 0 && (
                  <MoveSubmenu
                    destinations={destinations}
                    move={actions.move}
                    portalContainer={portalContainer}
                  />
                )}
                <Menu.Item className={menuItem} onSelect={actions.select}>
                  {t("wishlist.selectMultiple")}
                </Menu.Item>
                <Menu.Item className={menuItem} onSelect={actions.selectAll}>
                  {actions.selectAllLabel}
                </Menu.Item>
              </ItemMenu>
            )}
          </>
        )}
      </div>
    );
  }

  function renderItemDetails() {
    return (
      <div
        inert={selecting}
        className={cn(
          "flex min-w-0 flex-col text-sm",
          wishlistTextOpticalSize,
          list
            ? popupList
              ? "gap-3"
              : "gap-2"
            : "gap-3 font-dm-sans tracking-[0.02em]",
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
            "block wrap-anywhere text-start font-semibold uppercase",
            !list && "leading-(--body-base-line-height) text-body",
          )}
        >
          {item.title}
          {variantLabel && (
            <span className="ms-2 inline-block font-normal text-body-subtle normal-case">
              {variantLabel}
            </span>
          )}
        </Link>
        {saved && item.quantity > 1 && (
          <p className="text-body-subtle">
            {t("product.quantity")} {item.quantity}
          </p>
        )}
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
    );
  }

  return (
    <li
      className={cn(
        "relative min-w-0",
        list
          ? overlay
            ? cn(
                "grid items-center gap-x-6 gap-y-4 px-px",
                overlayListThumb,
                popupList &&
                  "@min-wishlist-item-actions/wishlist:grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)_minmax(0,12.5rem)]",
              )
            : "grid grid-rows-[auto_1fr_auto] gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,2fr)] lg:grid-rows-1 lg:items-center lg:gap-6"
          : "flex flex-col gap-5 px-px",
      )}
    >
      <div
        inert={selecting}
        className="relative aspect-square overflow-hidden rounded-(--radius-md) bg-(--color-background-subtle)"
      >
        <Link
          to={href}
          aria-label={item.title}
          className="group block size-full"
        >
          {productImage}
        </Link>
        {selecting && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-2.5 grid size-5 place-items-center text-(--btn-primary-text)",
              overlay
                ? "rounded-(--radius-sm) border border-line bg-(--color-text-subtle)"
                : "rounded-full bg-(--btn-primary-bg)",
              list && overlay ? "start-2.5" : "end-2.5",
              list && !overlay && "lg:start-2.5 lg:end-auto",
            )}
          >
            {selection && <CheckIcon size={12} />}
          </span>
        )}
      </div>
      {renderItemDetails()}
      {renderItemActions()}
      {selecting && (
        <button
          type="button"
          aria-label={t("wishlist.selectItem", { product: item.title })}
          aria-pressed={selection}
          disabled={busy}
          className="absolute inset-0 z-10 cursor-pointer rounded-(--radius-md) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-body disabled:cursor-default"
          onClick={onSelect}
        />
      )}
    </li>
  );
}
