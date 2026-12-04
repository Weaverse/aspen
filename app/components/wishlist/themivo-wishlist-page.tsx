import {
  CaretDownIcon,
  CheckIcon,
  GridNineIcon,
  HeartIcon,
  ListIcon,
  PencilSimpleIcon,
  PlusIcon,
  ShareNetworkIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useFetcher, useRouteLoaderData } from "react-router";
import {
  Button,
  variants,
  PRIMARY_ACTION_DESKTOP_HOVER,
} from "~/components/button";
import Link from "~/components/link";
import { AddToCartButton } from "~/components/product/add-to-cart-button";
import { useLocale } from "~/hooks/use-locale";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import { useThemivoTranslation } from "~/hooks/use-themivo-translation";
import type { RootLoader } from "~/root";
import type { action, loader } from "~/routes/($locale).wishlist";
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
  WishlistPageItem,
} from "./themivo-wishlist-page-item";
import {
  wishlistControl as control,
  wishlistIconControl as iconControl,
  wishlistSectionHeading as sectionHeading,
} from "./themivo-wishlist-page-styles";
import { useWishlistLayout } from "./use-wishlist-layout";
import { WishlistEmptyImage } from "./wishlist-empty-image";

type Wishlist = Awaited<ReturnType<typeof loader>>;
type Item = Wishlist["items"][number];

const itemKey = ({ productId, variantId }: Item) => `${productId}:${variantId}`;

export function ThemivoWishlistPage({ wishlist }: { wishlist: Wishlist }) {
  const t = useThemivoTranslation();
  const savedEnabled = useSavedForLaterPage();
  const path = usePrefixPathWithLocale("/wishlist");
  const appearance = useRouteLoaderData<RootLoader>("root")?.themivoAppearance;
  const [dialog, setDialog] = useState<{
    intent: ListDialog;
    list: Wishlist["selected"];
  }>();
  const defaultList =
    wishlist.lists.find((entry) => entry.isDefault) ?? wishlist.lists[0];
  const customLists = wishlist.lists.filter(({ id }) => id !== defaultList?.id);
  const showNew = appearance?.multipleLists !== false;
  const selectedId = wishlist.selected?.id;
  const locale = useLocale();
  const returnQuery = wishlist.viewingSaved
    ? { view: "saved" }
    : selectedId && selectedId !== defaultList?.id
      ? { list: selectedId }
      : null;
  const login = customerAccountLoginPath(
    returnQuery ? `${path}?${new URLSearchParams(returnQuery)}` : path,
    locale,
  );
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
      aria-label={t("wishlist.lists")}
      className="order-2 flex flex-wrap items-center gap-3 lg:order-1"
    >
      {tabs.map(({ id, name, count, to, active }) => (
        <Link
          key={id}
          to={to}
          variant={active ? "primary" : "outline"}
          aria-current={active ? "page" : undefined}
          className={cn(
            control,
            "max-w-full whitespace-normal",
            active && PRIMARY_ACTION_DESKTOP_HOVER,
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
            className={control}
            onClick={() => openDialog("create")}
          >
            {newListLabel}
          </Button>
        ) : (
          <a
            href={login}
            className={variants({ variant: "outline", className: control })}
          >
            {newListLabel}
          </a>
        ))}
    </nav>
  );

  return (
    <section
      className="bg-background text-body"
      aria-labelledby="wishlist-title"
    >
      <div
        className={cn(
          "mx-auto flex flex-col gap-12 px-5 pt-20 pb-30 md:px-8 lg:px-10",
          wishlist.items.length ? "max-w-7xl" : "max-w-5xl",
        )}
      >
        <header className="flex flex-col gap-3">
          <h1
            id="wishlist-title"
            className="font-heading text-[2.75rem] leading-[1.1] tracking-[-0.03em] uppercase"
          >
            {t("wishlist.title")}
          </h1>
          <p className="text-(--color-text-light) text-sm tracking-[0.01em]">
            {t("wishlist.pageDescription")}
          </p>
        </header>
        {wishlist.error ? (
          <p role="alert">{t(wishlist.error)}</p>
        ) : (
          <WishlistContents
            key={wishlist.viewingSaved ? "saved" : (selectedId ?? "default")}
            wishlist={wishlist}
            tabs={listTabs}
            login={login}
            onDialog={openDialog}
          />
        )}
      </div>
      {dialog && (
        <WishlistListDialog
          key={dialog.intent + (dialog.list?.id ?? "")}
          intent={dialog.intent}
          signedIn={wishlist.signedIn}
          list={
            wishlist.lists.find((item) => item.id === dialog.list?.id) ??
            dialog.list
          }
          close={() => setDialog(undefined)}
        />
      )}
    </section>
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
}: {
  wishlist: Wishlist;
  tabs: ReactNode;
  login: string;
  onDialog: (intent: ListDialog) => void;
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
  const listId = viewingSaved ? "saved" : selected?.id;
  const writable = Boolean(selected && selected.role !== "viewer");
  const owner = selected?.role === "owner";
  const canInvite =
    wishlist.signedIn &&
    appearance?.multipleLists !== false &&
    appearance?.collaborators !== false;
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
  const selectedItems = items.filter((item) => keys.has(itemKey(item)));
  const cartLines = selectedItems.flatMap((item) =>
    item.merchandiseId
      ? [{ merchandiseId: item.merchandiseId, quantity: item.quantity }]
      : [],
  );
  const itemCount = t(
    count === 1 ? "wishlist.itemCountOne" : "wishlist.itemCount",
    { count },
  );
  const busy = mutation.state !== "idle";
  const error =
    mutation.data && "error" in mutation.data ? mutation.data.error : undefined;

  useEffect(() => {
    if (start.current !== wishlist.items) {
      start.current = wishlist.items;
      seenPage.current = page.data;
      setPages([]);
      setKeys(new Set());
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
  }, [wishlist.items, page.data, page.state]);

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
    setKeys(new Set(items.map(itemKey)));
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

  return (
    <div className="flex min-w-0 flex-col gap-7 lg:gap-9">
      {tabs}
      <div className="order-1 flex flex-wrap items-center justify-between gap-3 lg:order-2">
        <div className="flex min-w-0 grow flex-wrap items-center justify-between gap-2 lg:block lg:grow-0">
          <div className="flex min-w-0 flex-wrap items-baseline gap-2 lg:block">
            <h2 className={cn(sectionHeading, "wrap-anywhere")}>{name}</h2>
            <span className="text-sm lg:hidden">({itemCount})</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="hidden text-sm uppercase lg:inline">
              ({itemCount})
            </span>
            {owner &&
              (appearance?.showShare !== false ||
                selected.shared ||
                canInvite) && (
                <button
                  type="button"
                  className={cn(iconControl, "order-2 lg:order-none")}
                  aria-label={t("wishlist.share")}
                  onClick={() => onDialog("share")}
                >
                  <ShareNetworkIcon className="size-5 lg:size-4" />
                </button>
              )}
            {owner &&
              (!selected.isDefault ||
                (wishlist.signedIn && appearance?.multipleLists !== false)) && (
                <button
                  type="button"
                  className={cn(iconControl, "order-1 lg:order-none")}
                  aria-label={t("wishlist.rename")}
                  onClick={() => onDialog("rename")}
                >
                  <PencilSimpleIcon className="size-5 lg:size-4" />
                </button>
              )}
            {owner && !selected.isDefault && (
              <button
                type="button"
                className={cn(iconControl, "order-3 lg:order-none")}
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
        {items.length > 0 &&
          (selecting ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <Button
                variant="underline"
                animate={false}
                className="p-0 uppercase"
                onClick={() => {
                  setSelecting(false);
                  setKeys(new Set());
                }}
              >
                {t("actions.cancel")}
              </Button>
              <Button
                variant="underline"
                animate={false}
                className="p-0 uppercase"
                onClick={selectAll}
              >
                {t("wishlist.selectAll")}
              </Button>
              {appearance?.showAddToCart !== false && (
                <AddToCartButton
                  width="auto"
                  lines={cartLines}
                  disabled={busy || cartLines.length !== selectedItems.length}
                  className={cn(
                    variants({ variant: "outline" }),
                    control,
                    "border!",
                  )}
                  cartOpenTiming="success"
                >
                  {t("product.addToCart")} <PlusIcon size={14} />
                </AddToCartButton>
              )}
              {destinations.length > 0 && (
                <DestinationMenu
                  destinations={destinations}
                  disabled={!keys.size || busy}
                  move={(id) => updateItems("move-items", selectedItems, id)}
                >
                  {t("wishlist.moveTo")} <CaretDownIcon size={14} />
                </DestinationMenu>
              )}
              <Button
                variant="outline"
                animate={false}
                className={control}
                disabled={!keys.size || busy}
                onClick={() => updateItems("remove-items", selectedItems)}
              >
                {t("wishlist.deleteSelected")}
                <TrashIcon size={14} />
              </Button>
            </div>
          ) : (
            <div
              className={cn(
                "items-center gap-3 lg:flex",
                allowLayoutSwitch ? "flex" : "hidden",
              )}
            >
              {writable && (
                <Button
                  variant="outline"
                  animate={false}
                  className={cn(control, "hidden lg:inline-flex")}
                  onClick={() => setSelecting(true)}
                >
                  {t("wishlist.select")} <CheckIcon size={14} />
                </Button>
              )}
              {allowLayoutSwitch && (
                <fieldset className="flex">
                  <legend className="sr-only">{t("wishlist.layout")}</legend>
                  {(["grid", "list"] as const).map((value) => {
                    const Icon = value === "grid" ? GridNineIcon : ListIcon;
                    return (
                      <Button
                        key={value}
                        variant="outline"
                        animate={false}
                        aria-label={t(`wishlist.${value}`)}
                        aria-pressed={layout === value}
                        className={cn(
                          "size-13 p-0 aria-pressed:text-body aria-[pressed=false]:text-(--color-text-light)",
                          value === "grid"
                            ? "rounded-e-none"
                            : "rounded-s-none border-s-0",
                        )}
                        onClick={() => chooseLayout(value)}
                      >
                        <Icon size={24} />
                      </Button>
                    );
                  })}
                </fieldset>
              )}
            </div>
          ))}
      </div>
      {!wishlist.signedIn && (
        <div className="order-3 rounded-(--radius-sm) bg-(--color-background-subtle) px-6 py-5 text-sm">
          {t("wishlist.signInNotice")}{" "}
          <a href={login} className="underline">
            {t("wishlist.signIn")}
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
              "grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3",
              layout === "grid" ? "lg:grid-cols-4" : "lg:grid-cols-2",
            )}
          >
            {items.map((item) => (
              <WishlistPageItem
                key={itemKey(item)}
                item={item}
                layout={layout}
                saved={viewingSaved}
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
                      }
                    : undefined
                }
              />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 pt-9 text-center">
            {appearance?.emptyShowIcon !== false && (
              <WishlistEmptyImage
                key={appearance?.emptyImageUrl}
                src={appearance?.emptyImageUrl}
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
                undefined,
                "wishlist.emptyDescription",
              )}
            </p>
            {appearance?.emptyShowButton !== false && (
              <Link
                to={appearance?.emptyButtonPath ?? "/collections/all"}
                variant="primary"
                className={cn(control, "mt-5", PRIMARY_ACTION_DESKTOP_HOVER)}
              >
                {t("wishlist.continueShopping")}
              </Link>
            )}
          </div>
        )}
        {!viewingSaved && wishlist.suggestions.length > 0 && (
          <WishlistSuggestions products={wishlist.suggestions} />
        )}
        {pageError && <p role="alert">{t(pageError)}</p>}
        {cursor && listId && (
          <Button
            variant="outline"
            animate={false}
            disabled={page.state !== "idle" || busy}
            loading={page.state === "loading"}
            className={cn(control, "self-center")}
            onClick={() => {
              setPageError(undefined);
              page.load(
                `${path}?${new URLSearchParams({ list: listId, cursor })}`,
              );
            }}
          >
            {t("wishlist.loadMore")}
          </Button>
        )}
      </div>
    </div>
  );
}
