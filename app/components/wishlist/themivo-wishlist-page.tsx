import {
  CaretDownIcon,
  CheckSquareIcon,
  HeartIcon,
  PencilIcon,
  PencilSimpleIcon,
  PlusIcon,
  ShareNetworkIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  type DragEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useFetcher, useRouteLoaderData } from "react-router";
import {
  Button,
  variants,
  PRIMARY_ACTION_DESKTOP_HOVER,
} from "~/components/button";
import {
  TransferCartItem,
  useSavedCartTransferPending,
} from "~/components/cart/cart-saved-for-later";
import Link from "~/components/link";
import { AddToCartButton } from "~/components/product/add-to-cart-button";
import { useLocale } from "~/hooks/use-locale";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import {
  useThemivoTranslation,
  useThemivoWishlistAppearance,
} from "~/hooks/use-themivo-translation";
import type { RootLoader } from "~/root";
import type { action, loader } from "~/routes/($locale).wishlist";
import { MEDIA_DESKTOP, MEDIA_MOBILE } from "~/utils/breakpoints";
import { cn } from "~/utils/cn";
import { customerAccountLoginPath } from "~/utils/customer-account";
import { ListForm, WishlistSuggestions } from "./themivo-wishlist";
import {
  type ListDialog,
  WishlistListDialog,
} from "./themivo-wishlist-list-dialog";
import {
  type Destination,
  DestinationMenu,
  productsWithMultipleWishlistVariants,
  WishlistPageItem,
} from "./themivo-wishlist-page-item";
import { ThemivoWishlistPageLayout } from "./themivo-wishlist-page-layout";
import {
  wishlistActionSize,
  wishlistActionText,
  wishlistBodyActionText,
  wishlistControl as control,
  wishlistControlHeight,
  wishlistIconControl as iconControl,
  wishlistPageColumns,
  wishlistPageItems,
  wishlistSectionHeading as sectionHeading,
  wishlistTextOpticalSize,
} from "./themivo-wishlist-page-styles";
import {
  useWishlistItemOrder,
  wishlistItemKey as itemKey,
  type WishlistOrderHistory,
} from "./use-wishlist-item-order";
import { useWishlistLayout } from "./use-wishlist-layout";
import { WishlistEmptyImage } from "./wishlist-empty-image";
import {
  useAddableWishlistItems,
  useWishlistInventoryPolicies,
  wishlistItemsToCartLines,
} from "./wishlist-cart-lines";
import { WishlistLayoutSwitch } from "./wishlist-layout-switch";

type Wishlist = Awaited<ReturnType<typeof loader>>;
type Item = Wishlist["items"][number];

const wishlistUnderlinedText =
  "font-dm-sans font-normal not-italic underline decoration-solid decoration-auto underline-offset-auto [text-decoration-skip-ink:none] [text-underline-position:from-font]";
const wishlistVisitLink = `${wishlistUnderlinedText} font-semibold ${wishlistActionText} tracking-[0.01em] text-body`;
const wishlistSelectionAction = `${wishlistUnderlinedText} p-0 ${wishlistActionSize} leading-none tracking-[0.02em] text-(--btn-outline-text) uppercase`;
const wishlistListPageSize = 8;
const wishlistGridPageRows = 4;

function observeToolbarWrap(controls: HTMLDivElement | null) {
  const toolbar = controls?.parentElement;
  const summary = controls?.previousElementSibling;
  if (!controls || !toolbar || !summary) {
    return;
  }
  const updateAlignment = () =>
    controls.toggleAttribute(
      "data-wrapped",
      controls.getBoundingClientRect().top >=
        summary.getBoundingClientRect().bottom,
    );
  updateAlignment();
  const observer = new ResizeObserver(updateAlignment);
  observer.observe(toolbar);
  observer.observe(summary);
  observer.observe(controls);
  return () => observer.disconnect();
}

function useWishlistTabDrag() {
  const gesture = useRef<{
    pointerId: number;
    startX: number;
    startScroll: number;
    dragging: boolean;
  } | null>(null);
  const suppressClick = useRef(false);

  function finish(event: PointerEvent<HTMLElement>) {
    if (gesture.current?.pointerId === event.pointerId) {
      gesture.current = null;
      event.currentTarget.removeAttribute("data-dragging");
    }
  }

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      const tabs = event.currentTarget;
      suppressClick.current = false;
      if (
        event.pointerType !== "mouse" ||
        event.button !== 0 ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        tabs.scrollWidth <= tabs.clientWidth
      ) {
        return;
      }

      gesture.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startScroll: tabs.scrollLeft,
        dragging: false,
      };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const drag = gesture.current;
      if (!drag || drag.pointerId !== event.pointerId) {
        return;
      }

      const delta = event.clientX - drag.startX;
      const tabs = event.currentTarget;
      if (!drag.dragging) {
        if (Math.abs(delta) < 6) {
          return;
        }
        drag.dragging = true;
        suppressClick.current = true;
        tabs.setPointerCapture(event.pointerId);
        tabs.setAttribute("data-dragging", "");
      }
      tabs.scrollLeft = drag.startScroll - delta;
    },
    onPointerLeave(event: PointerEvent<HTMLElement>) {
      if (!gesture.current?.dragging) {
        finish(event);
      }
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
    onDragStart(event: DragEvent<HTMLElement>) {
      event.preventDefault();
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (suppressClick.current && event.detail > 0) {
        suppressClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      }
    },
  };
}

const savedItemFields = ({ productId, variantId }: Item) => ({
  productId,
  variantId,
});

type WishlistOverlay = {
  orderHistory?: WishlistOrderHistory;
  menuContainer: HTMLElement | null;
  mode: "drawer" | "popup";
  navigate: (href: string) => void;
  onAdded: () => void;
  pending: boolean;
};

export function ThemivoWishlistPage({
  wishlist,
  overlay,
}: {
  wishlist: Wishlist;
  overlay?: WishlistOverlay;
}) {
  const t = useThemivoTranslation();
  const savedEnabled = useSavedForLaterPage();
  const path = usePrefixPathWithLocale("/wishlist");
  const appearance = useRouteLoaderData<RootLoader>("root")?.themivoAppearance;
  const [dialog, setDialog] = useState<{
    intent: ListDialog;
    list: Wishlist["selected"];
  }>();
  const listTabsRef = useRef<HTMLElement>(null);
  const listTabDrag = useWishlistTabDrag();
  const orderHistory = useRef<WishlistOrderHistory>(new Map());
  const selectedId = wishlist.selected?.id;
  const overlayMode = overlay?.mode;
  useEffect(() => {
    if (overlayMode) {
      listTabsRef.current
        ?.querySelector('[aria-current="page"]')
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [overlayMode, selectedId, wishlist.viewingSaved]);
  const defaultList =
    wishlist.lists.find((entry) => entry.isDefault) ?? wishlist.lists[0];
  const customLists = wishlist.lists.filter(({ id }) => id !== defaultList?.id);
  const showNew = appearance?.multipleLists !== false;
  const locale = useLocale();
  const returnQuery = wishlist.viewingSaved
    ? { view: "saved" }
    : selectedId && selectedId !== defaultList?.id
      ? { list: selectedId }
      : null;
  const currentListPath = returnQuery
    ? `${path}?${new URLSearchParams(returnQuery)}`
    : path;
  const login = customerAccountLoginPath(currentListPath, locale);
  function openDialog(intent: ListDialog) {
    setDialog({
      intent,
      list: intent === "create" ? undefined : wishlist.selected,
    });
  }

  const tabs = [
    {
      id: "default",
      name: defaultList?.name ?? t("wishlist.myWishlist"),
      count: defaultList ? (wishlist.listCounts[defaultList.id] ?? 0) : 0,
      to: path,
      active:
        !wishlist.viewingSaved &&
        (!selectedId || selectedId === defaultList?.id),
    },
    ...(savedEnabled
      ? [
          {
            id: "saved",
            name: t("wishlist.savedForLater"),
            count: wishlist.savedCount,
            to: `${path}?view=saved`,
            active: wishlist.viewingSaved,
          },
        ]
      : []),
    ...customLists.map((list) => ({
      id: list.id,
      name: list.name,
      count: wishlist.listCounts[list.id] ?? 0,
      to: `${path}?${new URLSearchParams({ list: list.id })}`,
      active: list.id === selectedId,
    })),
  ];
  const newListLabel = (
    <>
      <PlusIcon size={14} />
      {t("wishlist.newList")}
    </>
  );
  const listTabs = (
    <nav
      ref={listTabsRef}
      aria-label={t("wishlist.lists")}
      {...listTabDrag}
      className={cn(
        "hidden-scroll flex min-w-0 max-w-full items-center gap-3 overflow-x-auto py-0.5 select-none data-[dragging]:cursor-grabbing data-[dragging]:[&>*]:cursor-grabbing!",
        overlay ? "mb-9 shrink-0" : "order-1 mb-2 flex-nowrap lg:mb-0",
      )}
    >
      {tabs.map(({ id, name, count, to, active }) => (
        <Link
          key={id}
          to={to}
          variant={active ? "primary" : "outline"}
          aria-current={active ? "page" : undefined}
          onClick={(event) => {
            if (
              overlay &&
              event.button === 0 &&
              !event.altKey &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey
            ) {
              event.preventDefault();
              if (!active && !overlay.pending) {
                overlay.navigate(to);
              }
            }
          }}
          className={cn(
            control,
            "shrink-0 whitespace-nowrap",
            active &&
              "hover:bg-(--btn-primary-bg) hover:text-(--btn-primary-text)",
          )}
        >
          {name} ({count})
        </Link>
      ))}
      {showNew &&
        (wishlist.signedIn ? (
          <Button
            variant="outline"
            animate={false}
            className={cn(
              control,
              overlay ? "shrink-0" : "shrink-0 whitespace-nowrap",
            )}
            disabled={overlay?.pending}
            onClick={() => openDialog("create")}
          >
            {newListLabel}
          </Button>
        ) : (
          <a
            href={login}
            className={variants({
              variant: "outline",
              className: cn(
                control,
                overlay ? "shrink-0" : "shrink-0 whitespace-nowrap",
              ),
            })}
          >
            {newListLabel}
          </a>
        ))}
    </nav>
  );

  const contents = wishlist.error ? (
    <div className="space-y-3">
      <p role="alert">{t(wishlist.error)}</p>
      {overlay &&
        (wishlist.error === "wishlist.loginRequired" ? (
          <a href={login} className="underline">
            {t("wishlist.signIn")}
          </a>
        ) : (
          <Button
            variant="outline"
            animate={false}
            disabled={overlay.pending}
            onClick={() => overlay.navigate(currentListPath)}
          >
            {t("system.tryAgain")}
          </Button>
        ))}
    </div>
  ) : (
    <WishlistContents
      key={wishlist.viewingSaved ? "saved" : (selectedId ?? "default")}
      wishlist={wishlist}
      tabs={overlay ? null : listTabs}
      login={login}
      onDialog={openDialog}
      overlay={overlay}
      currentListPath={currentListPath}
      orderHistory={overlay?.orderHistory ?? orderHistory.current}
    />
  );
  const listDialog = dialog && (
    <WishlistListDialog
      key={dialog.intent + (dialog.list?.id ?? "")}
      intent={dialog.intent}
      signedIn={wishlist.signedIn}
      list={
        wishlist.lists.find((item) => item.id === dialog.list?.id) ??
        dialog.list
      }
      close={() => setDialog(undefined)}
      onNavigate={overlay?.navigate}
    />
  );

  if (overlay) {
    return (
      <>
        {!wishlist.error && listTabs}
        {contents}
        {listDialog}
      </>
    );
  }

  return (
    <>
      <ThemivoWishlistPageLayout
        title={t("wishlist.title")}
        description={t("wishlist.pageDescription")}
        compactTopPadding
      >
        {contents}
      </ThemivoWishlistPageLayout>
      {listDialog}
    </>
  );
}

function useSavedForLaterPage() {
  const root = useRouteLoaderData<RootLoader>("root");
  return (
    root?.themivoAppearance?.saveForLater === true && !root.themivoScriptShop
  );
}

function WishlistContents({
  wishlist,
  tabs,
  login,
  onDialog,
  overlay,
  currentListPath,
  orderHistory,
}: {
  wishlist: Wishlist;
  tabs: ReactNode;
  login: string;
  onDialog: (intent: ListDialog) => void;
  overlay?: WishlistOverlay;
  currentListPath: string;
  orderHistory: WishlistOrderHistory;
}) {
  const t = useThemivoTranslation();
  const path = usePrefixPathWithLocale("/wishlist");
  const appearance = useRouteLoaderData<RootLoader>("root")?.themivoAppearance;
  const savedEnabled = useSavedForLaterPage();
  const { selected, viewingSaved } = wishlist;
  const page = useFetcher<typeof loader>();
  const mutation = useFetcher<typeof action>();
  const seenPage = useRef(page.data);
  const start = useRef(wishlist.items);
  const handledMutation = useRef(mutation.data);
  const [pages, setPages] = useState<Wishlist[]>([]);
  const allowLayoutSwitch = appearance?.allowLayoutSwitch === true;
  const { layout, chooseLayout } = useWishlistLayout(
    appearance?.wishlistLayout ?? "grid",
    allowLayoutSwitch,
  );
  const overlayMode = overlay?.mode;
  const usesVisiblePages = overlayMode !== "drawer";
  const [visiblePages, setVisiblePages] = useState(1);
  const [gridColumns, setGridColumns] = useState(2);
  useEffect(() => {
    if (!usesVisiblePages || layout !== "grid") {
      return;
    }
    const mobile = window.matchMedia(MEDIA_MOBILE);
    const desktop = window.matchMedia(MEDIA_DESKTOP);
    const update = () =>
      setGridColumns(desktop.matches ? 4 : mobile.matches ? 2 : 3);
    update();
    mobile.addEventListener("change", update);
    desktop.addEventListener("change", update);
    return () => {
      mobile.removeEventListener("change", update);
      desktop.removeEventListener("change", update);
    };
  }, [layout, usesVisiblePages]);
  const [selecting, setSelecting] = useState(false);
  const [keys, setKeys] = useState(new Set<string>());
  const [pageError, setPageError] = useState<string>();
  const items = [
    ...new Map(
      [wishlist, ...pages].flatMap((p) =>
        p.items.map((item) => [itemKey(item), item] as const),
      ),
    ).values(),
  ];
  const cursor = (pages.at(-1) ?? wishlist).nextCursor;
  const visiblePageSize =
    layout === "list"
      ? wishlistListPageSize
      : gridColumns * wishlistGridPageRows;
  const visibleLimit = visiblePages * visiblePageSize;
  useWishlistInventoryPolicies(items);
  const orderedItems = useWishlistItemOrder(items, {
    saved: viewingSaved,
    selecting,
    history: orderHistory,
    listKey: viewingSaved ? "saved" : (selected?.id ?? "default"),
  });
  const visibleItems = usesVisiblePages
    ? orderedItems.slice(0, visibleLimit)
    : orderedItems;
  const productsWithVariants = productsWithMultipleWishlistVariants(items);
  const hasMoreItems = Boolean(cursor) || visibleItems.length < items.length;
  const listId = viewingSaved ? "saved" : selected?.id;
  const writable = Boolean(selected && selected.role !== "viewer");
  const owner = selected?.role === "owner";
  const canInvite =
    wishlist.signedIn &&
    appearance?.multipleLists !== false &&
    appearance?.collaborators !== false;
  const canShare =
    owner && (appearance?.showShare !== false || selected.shared || canInvite);
  const canRename =
    owner &&
    (!selected.isDefault ||
      (wishlist.signedIn && appearance?.multipleLists !== false));
  const count = viewingSaved
    ? wishlist.savedCount
    : listId
      ? (wishlist.listCounts[listId] ?? items.length)
      : 0;
  const name = viewingSaved
    ? t("wishlist.savedForLater")
    : (selected?.name ?? t("wishlist.myWishlist"));
  const destinations: Destination[] = wishlist.lists
    .filter((list) => list.id !== listId && list.role !== "viewer")
    .map((list) => ({
      id: list.id,
      name: list.name,
      count: wishlist.listCounts[list.id] ?? 0,
    }));
  if (savedEnabled && !viewingSaved) {
    destinations.unshift({
      id: "saved",
      name: t("wishlist.savedForLater"),
      count: wishlist.savedCount,
    });
  }
  const selectedItems = visibleItems.filter((item) => keys.has(itemKey(item)));
  const addableSelection = useAddableWishlistItems(selectedItems, viewingSaved);
  const cartLines = wishlistItemsToCartLines(addableSelection);
  const itemCount = t(
    count === 1 ? "wishlist.itemCountOne" : "wishlist.itemCount",
    { count },
  );
  const savedTransferPending = useSavedCartTransferPending();
  const busy =
    mutation.state !== "idle" ||
    Boolean(overlay?.pending) ||
    (viewingSaved && savedTransferPending);
  const canSelectSaved = viewingSaved;
  const hasSelectControl = writable || canSelectSaved;
  const hasBothToolbarControls = hasSelectControl && allowLayoutSwitch;
  const selectLabel = t("wishlist.select");
  const restoreSavedFromFooter = viewingSaved && Boolean(overlay);
  const addableItems = useAddableWishlistItems(items, viewingSaved);
  const allCartLines = wishlistItemsToCartLines(addableItems);
  const visibleAddableItems = visibleItems.filter((item) =>
    addableItems.includes(item),
  );
  const error =
    mutation.data && "error" in mutation.data ? mutation.data.error : undefined;

  useEffect(() => {
    if (start.current !== wishlist.items) {
      start.current = wishlist.items;
      seenPage.current = page.data;
      setPages([]);
      if (!wishlist.nextCursor) {
        const currentKeys = new Set(wishlist.items.map(itemKey));
        setKeys((previous) => {
          const remaining = new Set(
            [...previous].filter((key) => currentKeys.has(key)),
          );
          return remaining.size === previous.size ? previous : remaining;
        });
      }
      setPageError(undefined);
    } else if (
      page.state === "idle" &&
      page.data &&
      page.data !== seenPage.current
    ) {
      seenPage.current = page.data;
      const nextPage = page.data;
      if (nextPage.error) {
        setPageError(nextPage.error);
      } else {
        setPages((previous) => [...previous, nextPage]);
      }
    }
  }, [wishlist.items, wishlist.nextCursor, page.data, page.state]);

  useEffect(() => {
    if (
      mutation.state !== "idle" ||
      !mutation.data ||
      handledMutation.current === mutation.data
    ) {
      return;
    }
    handledMutation.current = mutation.data;
    if (!("error" in mutation.data) || !mutation.data.error) {
      setSelecting(false);
      setKeys(new Set());
    }
  }, [mutation.data, mutation.state]);

  function selectAll() {
    setSelecting(true);
    setKeys(new Set(visibleItems.map(itemKey)));
  }

  function getSelectAllLabel() {
    return t(
      hasMoreItems ? "wishlist.selectLoadedItems" : "wishlist.selectAll",
    );
  }

  function cancelSelection() {
    setSelecting(false);
    setKeys(new Set());
  }

  function updateItems(
    intent: "move-items" | "remove-items",
    selection: Item[],
    target?: string,
  ) {
    if (busy || !listId || !selection.length) {
      return;
    }
    const form = new FormData();
    form.set("listId", listId);
    form.set("intent", intent);
    if (target) {
      form.set("toListId", target);
    }
    for (const item of selection) {
      form.append("item", itemKey(item));
    }
    mutation.submit(form, { method: "post", action: path });
  }

  function loadMore() {
    let requestedLimit = visibleLimit;
    if (usesVisiblePages && items.length >= visibleLimit) {
      requestedLimit += visiblePageSize;
      setVisiblePages(visiblePages + 1);
    }
    if (!cursor || !listId) {
      return;
    }
    if (usesVisiblePages && items.length >= requestedLimit) {
      return;
    }
    setPageError(undefined);
    page.load(`${path}?${new URLSearchParams({ list: listId, cursor })}`);
  }

  function renderFooter() {
    if (!overlay) {
      return null;
    }
    const popupFooter = overlayMode === "popup";
    const addAllDisabled = busy || Boolean(cursor) || !allCartLines.length;
    const addAllContainer = "min-w-0 w-48.75";
    const addAllClassName = cn(
      control,
      wishlistBodyActionText,
      wishlistActionText,
      "w-full px-6! py-0!",
    );
    const addAllText = t("wishlist.addAllToBag");
    const addAllLabel = (
      <>
        <span className="min-w-0 truncate" title={addAllText}>
          {addAllText}
        </span>
        <PlusIcon aria-hidden="true" size={14} className="shrink-0" />
      </>
    );
    return (
      <footer
        className={cn(
          "flex shrink-0 items-center gap-3 bg-background p-4",
          popupFooter
            ? "-mb-4 max-md:-mx-4 max-md:rounded-(--radius-md) md:-mb-6 lg:-mb-4"
            : "-mx-5 -mb-6 rounded-(--radius-md) max-md:-mx-4 max-xl:-mb-[max(24px,env(safe-area-inset-bottom))] max-xl:pb-[max(16px,env(safe-area-inset-bottom))]",
        )}
      >
        <Dialog.Close asChild>
          <Link
            to={currentListPath}
            className={cn(
              wishlistVisitLink,
              wishlistTextOpticalSize,
              "min-w-0 shrink-0 grow basis-24 justify-start wrap-anywhere whitespace-normal text-start decoration-from-font",
            )}
          >
            <span className={popupFooter ? "md:hidden" : "md:max-lg:hidden"}>
              {t("wishlist.visitWishlistDrawer")}
            </span>
            <span
              className={
                popupFooter ? "hidden md:inline" : "hidden md:max-lg:inline"
              }
            >
              {t("wishlist.visitWishlist")}
            </span>
          </Link>
        </Dialog.Close>
        {appearance?.showAddToCart !== false &&
          (restoreSavedFromFooter ? (
            <TransferCartItem
              intent="restore"
              fields={addableItems.map(savedItemFields)}
              disabled={addAllDisabled}
              onRestored={overlay.onAdded}
              className={addAllContainer}
              buttonVariant="secondary"
              buttonClassName={addAllClassName}
            >
              {addAllLabel}
            </TransferCartItem>
          ) : (
            <AddToCartButton
              lines={allCartLines}
              disabled={addAllDisabled}
              onAdded={overlay.onAdded}
              cartOpenTiming="manual"
              variant="secondary"
              containerClassName={addAllContainer}
              className={addAllClassName}
            >
              {addAllLabel}
            </AddToCartButton>
          ))}
      </footer>
    );
  }

  function keepsDrawerControlsTogether() {
    return overlayMode === "drawer" && hasBothToolbarControls;
  }

  function toolbarControlLayout() {
    if (keepsDrawerControlsTogether()) {
      return "flex min-w-0 max-w-full flex-[1_0_max-content] justify-end data-wrapped:justify-between";
    }
    if (overlay) {
      return cn(
        "flex flex-1 flex-wrap justify-end @max-wishlist-toolbar/wishlist:justify-between",
        hasBothToolbarControls &&
          "max-lg:max-w-full max-lg:flex-[1_0_max-content] max-lg:flex-nowrap max-lg:justify-between",
        overlayMode === "popup" && "md:max-lg:not-data-wrapped:justify-end",
      );
    }
    if (hasBothToolbarControls) {
      return "flex max-md:min-w-0 max-md:max-w-full max-md:flex-[1_0_max-content] max-md:justify-end max-md:data-wrapped:justify-between";
    }
    return hasSelectControl || allowLayoutSwitch ? "flex" : "hidden";
  }

  function renderListSummary() {
    const RenameIcon = overlay ? PencilIcon : PencilSimpleIcon;
    const actionClass = cn(iconControl, overlay ? "-my-1" : "max-lg:-my-1");
    return (
      <div
        className={cn(
          "min-w-0",
          overlay
            ? cn(
                wishlistControlHeight,
                "flex max-w-full flex-col justify-center gap-0.5",
                !keepsDrawerControlsTogether() &&
                  "@max-wishlist-toolbar/wishlist:w-full",
                overlayMode === "drawer" && selecting && "w-full",
              )
            : cn(
                "flex max-w-full flex-col gap-0.5 lg:block",
                selecting && "max-md:w-full",
              ),
        )}
      >
        <div>
          <h2
            className={cn(
              sectionHeading,
              "wrap-anywhere",
              overlay && "font-normal",
            )}
          >
            {name}
          </h2>
        </div>
        <div
          className={cn(
            "flex items-center",
            !overlay && "max-lg:flex-wrap lg:gap-1",
          )}
        >
          <span
            className={cn(
              "text-sm uppercase",
              overlay
                ? `me-3 font-dm-sans font-normal tracking-[0.01em] ${wishlistTextOpticalSize}`
                : "max-lg:me-3 max-lg:font-dm-sans max-lg:tracking-[0.01em]",
            )}
          >
            ({itemCount})
          </span>
          {canShare && (
            <button
              type="button"
              className={actionClass}
              aria-label={t("wishlist.share")}
              disabled={overlay?.pending}
              onClick={() => onDialog("share")}
            >
              <ShareNetworkIcon size={16} />
            </button>
          )}
          {canRename && (
            <button
              type="button"
              className={actionClass}
              aria-label={t("wishlist.rename")}
              disabled={overlay?.pending}
              onClick={() => onDialog("rename")}
            >
              <RenameIcon size={16} />
            </button>
          )}
          {owner && !selected.isDefault && (
            <button
              type="button"
              className={actionClass}
              aria-label={t("wishlist.delete")}
              onClick={() => onDialog("delete")}
            >
              <TrashIcon size={16} />
            </button>
          )}
          {selected && !owner && (
            <ListForm
              intent="leave"
              label="wishlist.leave"
              listId={selected.id}
            />
          )}
        </div>
      </div>
    );
  }

  function renderToolbar() {
    const mobilePopupSelection = overlayMode === "popup" && selecting;
    const selectionAction = cn(
      wishlistSelectionAction,
      mobilePopupSelection &&
        "max-md:min-h-(--wishlist-control-size) max-md:px-1",
    );
    return (
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3",
          "order-2",
          mobilePopupSelection && "max-md:gap-y-4",
        )}
      >
        {renderListSummary()}
        {(items.length > 0 ||
          overlayMode === "drawer" ||
          (canSelectSaved && selecting)) &&
          (selecting && (items.length > 0 || canSelectSaved) ? (
            <div
              className={cn(
                "flex flex-wrap items-center gap-x-3 gap-y-2",
                overlay ? "min-w-0 gap-y-3" : "max-md:min-w-0 max-md:gap-y-3",
              )}
            >
              <div
                className={cn(
                  overlay
                    ? "flex items-center gap-5 @max-wishlist-toolbar/wishlist:w-full"
                    : "max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-5 md:contents",
                  mobilePopupSelection && "max-md:w-full max-md:gap-3",
                )}
              >
                <Button
                  variant={null}
                  animate={false}
                  className={selectionAction}
                  disabled={busy}
                  onClick={cancelSelection}
                >
                  {t("actions.cancel")}
                </Button>
                <Button
                  variant={null}
                  animate={false}
                  className={selectionAction}
                  disabled={busy || !visibleItems.length}
                  onClick={selectAll}
                >
                  {getSelectAllLabel()}
                </Button>
              </div>
              {canSelectSaved ? (
                <TransferCartItem
                  intent="restore"
                  fields={addableSelection.map(savedItemFields)}
                  disabled={busy || !addableSelection.length}
                  onRestored={() => {
                    cancelSelection();
                    overlay?.onAdded();
                  }}
                  buttonVariant="outline"
                  buttonClassName={control}
                >
                  {t("wishlist.moveToCart")} <PlusIcon size={14} />
                </TransferCartItem>
              ) : (
                appearance?.showAddToCart !== false && (
                  <AddToCartButton
                    width="auto"
                    lines={cartLines}
                    disabled={busy || cartLines.length === 0}
                    variant="outline"
                    className={control}
                    cartOpenTiming={overlay ? "manual" : "success"}
                    onAdded={overlay?.onAdded}
                  >
                    {t("wishlist.addToBag")} <PlusIcon size={14} />
                  </AddToCartButton>
                )
              )}
              {destinations.length > 0 && (
                <DestinationMenu
                  portalContainer={overlay?.menuContainer}
                  destinations={destinations}
                  disabled={!selectedItems.length || busy}
                  move={(id) => updateItems("move-items", selectedItems, id)}
                >
                  {t("wishlist.moveTo")} <CaretDownIcon size={14} />
                </DestinationMenu>
              )}
              <Button
                variant="outline"
                animate={false}
                className={control}
                disabled={!selectedItems.length || busy}
                onClick={() => updateItems("remove-items", selectedItems)}
              >
                {t("wishlist.deleteSelected")}
                <TrashIcon size={14} />
              </Button>
            </div>
          ) : (
            <div
              ref={
                overlayMode === "popup" || hasBothToolbarControls
                  ? observeToolbarWrap
                  : undefined
              }
              className={cn("items-center gap-3", toolbarControlLayout())}
            >
              {hasSelectControl && (
                <Button
                  variant="outline"
                  animate={false}
                  className={cn(control, "min-w-0 max-w-40 font-normal")}
                  disabled={busy || items.length === 0}
                  onClick={() => setSelecting(true)}
                >
                  <span className="min-w-0 truncate" title={selectLabel}>
                    {selectLabel}
                  </span>
                  <CheckSquareIcon
                    aria-hidden="true"
                    size={14}
                    className="shrink-0"
                  />
                </Button>
              )}
              {allowLayoutSwitch && (
                <WishlistLayoutSwitch
                  layout={layout}
                  onChange={chooseLayout}
                  disabled={Boolean(overlay) && (busy || items.length === 0)}
                />
              )}
            </div>
          ))}
      </div>
    );
  }

  const contents = (
    <div
      className={cn(
        "flex min-w-0 flex-col",
        overlay ? "gap-9" : "gap-7 lg:gap-9",
      )}
    >
      {tabs}
      {renderToolbar()}
      {!wishlist.signedIn && (
        <div
          className={cn(
            "order-3 flex items-center gap-2 rounded-(--radius-sm) bg-(--color-background-subtle) px-6 py-4.5 font-dm-sans text-sm",
            wishlistTextOpticalSize,
          )}
        >
          <span className="min-w-0 font-normal tracking-[0.01em]">
            {t("wishlist.signInNotice")}
          </span>
          <a
            href={login}
            className={cn(
              wishlistUnderlinedText,
              "shrink-0 whitespace-nowrap font-semibold tracking-[0.02em] decoration-from-font",
            )}
          >
            {t("wishlist.logIn")}
          </a>
        </div>
      )}
      {error && (
        <p role="alert" className="order-4">
          {t(error)}
        </p>
      )}
      <div className="order-5 flex flex-col gap-10">
        {items.length ? (
          <ul
            className={cn(
              "grid gap-x-4 gap-y-6",
              overlay
                ? layout === "list"
                  ? "grid-cols-1"
                  : cn(
                      "grid-cols-2",
                      overlayMode === "popup" &&
                        "md:grid-cols-3 lg:grid-cols-4",
                    )
                : cn(
                    wishlistPageItems,
                    wishlistPageColumns[layout],
                    layout === "list" && "lg:gap-x-9",
                  ),
            )}
          >
            {visibleItems.map((item) => (
              <WishlistPageItem
                key={itemKey(item)}
                item={item}
                layout={layout}
                overlay={overlayMode}
                portalContainer={overlay?.menuContainer}
                onAdded={overlay?.onAdded}
                saved={viewingSaved}
                distinguishVariant={productsWithVariants.has(item.productId)}
                selection={selecting ? keys.has(itemKey(item)) : undefined}
                busy={busy}
                onSelect={() =>
                  setKeys((previous) => {
                    const next = new Set(previous);
                    const key = itemKey(item);
                    if (next.has(key)) {
                      next.delete(key);
                    } else {
                      next.add(key);
                    }
                    return next;
                  })
                }
                destinations={writable || viewingSaved ? destinations : []}
                moveSaved={
                  viewingSaved
                    ? (id) => updateItems("move-items", [item], id)
                    : undefined
                }
                actions={
                  writable
                    ? {
                        move: (id) => updateItems("move-items", [item], id),
                        remove: () => updateItems("remove-items", [item]),
                        select: () => {
                          setSelecting(true);
                          setKeys(new Set([itemKey(item)]));
                        },
                        selectAll,
                        selectAllLabel: getSelectAllLabel(),
                      }
                    : undefined
                }
              />
            ))}
          </ul>
        ) : (
          <WishlistEmptyState viewingSaved={viewingSaved} />
        )}
        {!viewingSaved && !items.length && !cursor && (
          <WishlistSuggestions products={wishlist.suggestions} />
        )}
        {pageError && <p role="alert">{t(pageError)}</p>}
        {hasMoreItems && listId && (
          <Button
            variant="outline"
            animate={false}
            disabled={page.state !== "idle" || busy}
            loading={page.state === "loading"}
            className={cn(control, "self-center")}
            onClick={loadMore}
          >
            {t("wishlist.next", undefined, "wishlist.loadMore")}
          </Button>
        )}
      </div>
    </div>
  );

  return overlay ? (
    <>
      <div
        className="hidden-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4"
        aria-busy={overlay.pending}
      >
        {contents}
      </div>
      {renderFooter()}
    </>
  ) : (
    contents
  );
}

function WishlistEmptyState({ viewingSaved }: { viewingSaved: boolean }) {
  const t = useThemivoTranslation();
  const appearance = useRouteLoaderData<RootLoader>("root")?.themivoAppearance;
  const emptyAppearance = useThemivoWishlistAppearance() ? appearance : null;

  return (
    <div className="flex flex-col items-center gap-3 pt-10 text-center">
      {emptyAppearance?.emptyShowIcon !== false && (
        <WishlistEmptyImage
          key={emptyAppearance?.emptyImageUrl}
          src={emptyAppearance?.emptyImageUrl}
          fallback={<HeartIcon size={36} aria-hidden="true" />}
        />
      )}
      <h3 className={sectionHeading}>
        {t(viewingSaved ? "wishlist.savedEmpty" : "wishlist.emptyTitle")}
      </h3>
      <p className="text-sm">
        {t(
          viewingSaved
            ? "wishlist.savedEmptyDescription"
            : "wishlist.emptyDescription",
        )}
      </p>
      {emptyAppearance?.emptyShowButton !== false && (
        <Link
          to={emptyAppearance?.emptyButtonPath ?? "/collections/all"}
          variant="primary"
          className={cn(control, "mt-5", PRIMARY_ACTION_DESKTOP_HOVER)}
        >
          {t("wishlist.continueShopping")}
        </Link>
      )}
    </div>
  );
}
