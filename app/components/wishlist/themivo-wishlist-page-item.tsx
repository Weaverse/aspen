import {
  BagIcon,
  CaretDownIcon,
  DotsThreeVerticalIcon,
} from "@phosphor-icons/react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  type ComponentProps,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useRouteLoaderData } from "react-router";
import { Button } from "~/components/button";
import { TransferCartItem } from "~/components/cart/cart-saved-for-later";
import { canAddCartLines, useCartStore } from "~/components/cart/store";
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
  wishlistButtonHeight,
  wishlistDrawerImageSize,
  wishlistListImageSizes,
  wishlistListRow,
  wishlistListStyle,
  wishlistMobileOptionsWidth,
  wishlistControl as control,
  wishlistTextOpticalSize,
} from "./themivo-wishlist-page-styles";
import { wishlistCartLine } from "./wishlist-cart-lines";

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
type MenuState = {
  root: Pick<
    ComponentProps<typeof Menu.Root>,
    "modal" | "open" | "onOpenChange"
  >;
  onCloseAutoFocus: ComponentProps<typeof Menu.Content>["onCloseAutoFocus"];
};

const menuContent =
  "z-(--z-storefront-dialog-priority) max-h-(--radix-dropdown-menu-content-available-height) max-w-(--radix-dropdown-menu-content-available-width) overflow-y-auto rounded-(--radius-md) border border-line bg-background p-6 text-body text-sm";
const menuItem =
  "cursor-pointer rounded-(--radius-xs) uppercase outline-none data-highlighted:underline";
const purchaseContainer = "min-w-0 flex-1 lg:col-span-2";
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
    purchase:
      "max-md:px-3! max-md:text-(length:--wishlist-action-size) max-md:leading-none",
    move: `min-w-34.5 py-0 ${wishlistTextOpticalSize} max-md:w-26 max-md:min-w-0 max-md:px-4`,
    options: wishlistMobileOptionsWidth,
  },
  page: {
    row: "max-md:@container/wishlist-actions gap-x-2.5 max-md:col-span-full md:grid md:grid-cols-[minmax(0,1fr)_auto]",
    move: `w-full px-2 py-0 ${wishlistTextOpticalSize}`,
    options: `${wishlistMobileOptionsWidth} [&>svg]:size-3.5`,
  },
  drawer: undefined,
};
const gridImageSizes = `${MEDIA_DESKTOP} 25vw, ${MEDIA_FROM_TABLET} 33vw, 50vw`;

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
    <Menu.Root {...menuState.root}>
      <Menu.Trigger asChild>
        <Button
          variant="outline"
          animate={false}
          className={cn(
            wishlistButtonHeight,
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
          onCloseAutoFocus={menuState.onCloseAutoFocus}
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
    <Menu.Root {...menuState?.root}>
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
          onCloseAutoFocus={menuState?.onCloseAutoFocus}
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

function GridPurchaseContent({ label }: { label: string }) {
  const labelRef = useRef<HTMLSpanElement>(null);
  const iconRef = useRef<SVGSVGElement>(null);
  const [iconOnly, setIconOnly] = useState(false);

  useLayoutEffect(() => {
    const text = labelRef.current;
    const icon = iconRef.current;
    const button = text?.closest("button");
    if (!text || !icon || !button) {
      return;
    }

    const update = () => {
      const { paddingLeft, paddingRight, columnGap } = getComputedStyle(button);
      const availableWidth =
        button.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
      const contentWidth =
        text.getBoundingClientRect().width +
        icon.getBoundingClientRect().width +
        parseFloat(columnGap);
      setIconOnly(contentWidth > availableWidth);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(button);
    observer.observe(text);
    return () => observer.disconnect();
  }, [label]);

  return (
    <>
      <span className={iconOnly ? "sr-only" : "min-w-0 truncate"} title={label}>
        <span ref={labelRef} className="inline-block whitespace-nowrap">
          {label}
        </span>
      </span>
      <BagIcon
        ref={iconRef}
        aria-hidden="true"
        size={14}
        className="shrink-0"
      />
    </>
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
  const committedOpenMenu = useRef<ItemMenuName | null>(null);
  useLayoutEffect(() => {
    committedOpenMenu.current = openMenu;
  }, [openMenu]);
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
  const cartLine = wishlistCartLine(item, saved);
  const canPurchase = useCartStore((state) =>
    Boolean(cartLine && canAddCartLines(state, [cartLine])),
  );
  const compactGridAction = !overlay && !list && canPurchase;
  const usePopupPurchaseStyle = overlay === "popup" && canPurchase;
  const itemPurchaseButton = cn(
    usePopupPurchaseStyle
      ? cn(popupPurchaseButton, listActions?.purchase)
      : purchaseButton,
    "py-0!",
    compactGridAction &&
      "@max-wishlist-grid-actions/wishlist-grid:gap-0.5 @max-wishlist-grid-actions/wishlist-grid:px-0.5!",
    overlay === "drawer" && (list || !canPurchase ? "md:px-1!" : "md:px-2!"),
    overlay === "drawer" && canPurchase && "text-body",
    overlay === "drawer" && !list && canPurchase && "md:gap-1",
    !canPurchase && "disabled:text-(--color-text-light) disabled:opacity-100!",
  );
  const purchaseLabel = canPurchase
    ? t("wishlist.addToBag")
    : t("product.unavailable");
  const mobileGridBagOnly = canPurchase && overlay && !list;
  const purchaseContent = compactGridAction ? (
    <GridPurchaseContent label={purchaseLabel} />
  ) : (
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
      <BagIcon aria-hidden="true" size={14} className="shrink-0" />
    </>
  );
  const itemPurchaseContainer = overlay
    ? cn(
        "min-w-0 flex-1",
        popupList && "@min-wishlist-item-actions/wishlist:col-span-2",
        popupList && canPurchase && "max-md:min-w-34.5",
      )
    : cn(purchaseContainer, list && "md:col-span-2");
  const showMove = list && destinations.length > 0;
  const moveClassName = overlay
    ? "min-w-0"
    : "min-w-0 max-md:w-26 @max-wishlist-list-actions/wishlist-actions:w-21";
  const savedPurchaseContainer = cn(
    itemPurchaseContainer,
    list &&
      (!moveSaved || destinations.length === 0) &&
      !overlay &&
      "md:col-span-1 lg:col-span-1",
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
            ? wishlistListImageSizes
            : wishlistDrawerImageSize
          : overlay === "drawer"
            ? "(max-width: 430px) 42vw, 195px"
            : list
              ? wishlistListImageSizes
              : gridImageSizes
      }
      alt={item.image.altText ?? item.title}
      loading="lazy"
      className="size-full object-cover transition-transform hover:scale-105 motion-reduce:transition-none"
    />
  );
  function itemMenuState(name: ItemMenuName): MenuState {
    return {
      root: {
        modal: false,
        open: openMenu === name,
        onOpenChange: (open) =>
          setOpenMenu((current) =>
            open ? name : current === name ? null : current,
          ),
      },
      onCloseAutoFocus: (event) => {
        // When switching menus, the old trigger must not take focus from the new menu.
        const activeMenu = committedOpenMenu.current;
        if (activeMenu && activeMenu !== name) {
          event.preventDefault();
        }
      },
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
              : undefined
            : cn(
                "mt-auto",
                compactGridAction && "max-md:@container/wishlist-grid",
              ),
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
              className={list && !overlay ? "md:col-start-2" : undefined}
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
                  disabled={!canPurchase || busy}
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
    const unavailableText =
      !canPurchase && !item.needsSellingPlanSelection
        ? "text-(--color-text-light)"
        : undefined;
    return (
      <div
        inert={selecting}
        className={cn(
          "flex min-w-0 flex-col text-sm",
          wishlistTextOpticalSize,
          list
            ? popupList
              ? "gap-3"
              : overlay
                ? "gap-2"
                : "gap-3 lg:gap-2"
            : "gap-3 font-dm-sans tracking-[0.02em]",
        )}
      >
        {hasSwatches && (
          <ul
            className={cn(
              "flex flex-wrap items-center",
              list ? (overlay ? "gap-1" : "gap-2 lg:gap-1") : "gap-2",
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
            "block wrap-anywhere text-start leading-(--text-sm--line-height) font-semibold uppercase",
            !list && "text-body",
            unavailableText,
          )}
        >
          {item.title}
          {variantLabel && (
            <span
              className={cn(
                "ms-2 inline-block font-normal text-body-subtle normal-case",
                unavailableText,
              )}
            >
              {variantLabel}
            </span>
          )}
        </Link>
        {saved && item.quantity > 1 && (
          <p className={cn("text-body-subtle", unavailableText)}>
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
              unavailableText,
            )}
            compareAtPriceClassName={cn(
              list
                ? "text-(--color-compare-price-text) line-through"
                : "text-(--color-text-light) line-through decoration-solid decoration-from-font [text-decoration-skip-ink:none] [text-underline-position:from-font]",
              unavailableText,
            )}
          />
        )}
      </div>
    );
  }

  return (
    <li
      style={list ? wishlistListStyle : undefined}
      className={cn(
        "relative min-w-0",
        list
          ? [
              wishlistListRow,
              popupList &&
                "@min-wishlist-item-actions/wishlist:grid-cols-[minmax(0,var(--wishlist-thumb-tablet))_minmax(0,1fr)_minmax(0,12.5rem)]",
              !overlay &&
                "md:grid-cols-[var(--wishlist-thumb-tablet)_minmax(0,1fr)_12.5rem] lg:grid-cols-[var(--wishlist-thumb-tablet)_minmax(0,1fr)_minmax(10rem,1fr)] lg:grid-rows-1 lg:gap-6 lg:px-0",
            ]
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
              "absolute top-2.5 grid size-5 place-items-center rounded-(--radius-sm) border border-line bg-(--color-text-subtle) text-body-inverse",
              list ? "start-2.5" : "end-2.5",
            )}
          >
            {selection && (
              <svg
                width={16}
                height={16}
                viewBox="0 0 16 16"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  transform="translate(4.16666 4.5)"
                  d="M8.162.123a.5.5 0 0 1 .048.706l-5.238 6a.5.5 0 0 1-.753 0L.123 4.429a.5.5 0 1 1 .754-.658L2.595 5.74 7.457.171a.5.5 0 0 1 .705-.048Z"
                  clipRule="evenodd"
                />
              </svg>
            )}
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
