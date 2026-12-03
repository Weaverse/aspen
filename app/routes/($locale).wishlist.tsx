import {
  type ActionFunctionArgs,
  data,
  type LoaderFunctionArgs,
  useLoaderData,
} from "react-router";
import { ThemivoWishlistPage } from "~/components/wishlist/themivo-wishlist-page";
import { revalidateWishlistAfterMutation } from "~/utils/revalidation";
import { readThemivoAppearance } from "~/utils/themivo-appearance.server";
import {
  hydrateThemivoItems,
  readThemivoSuggestions,
} from "~/utils/themivo-products.server";
import {
  changeThemivoList,
  changeThemivoWishlistPageItems,
  checkThemivoPost,
  readThemivoList,
  readThemivoSavedCart,
  readThemivoWishlist,
  ThemivoError,
  themivoEnabled,
  themivoErrorKey,
} from "~/utils/themivo-wishlist.server";

export const shouldRevalidate: typeof revalidateWishlistAfterMutation = (
  args,
) =>
  args.formMethod?.toUpperCase() === "POST" &&
  args.formAction &&
  /\/api\/wishlist\/saved-cart(?:\.data)?\/?$/.test(
    new URL(args.formAction, args.currentUrl).pathname,
  )
    ? args.defaultShouldRevalidate
    : revalidateWishlistAfterMutation(args);

export async function loader({ request, context }: LoaderFunctionArgs) {
  if (!themivoEnabled(context)) {
    throw new Response(null, { status: 404 });
  }
  const url = new URL(request.url);
  const params = url.searchParams;
  try {
    const { shopper, snapshot, rules } = await readThemivoWishlist(context);
    const lists = snapshot.lists.filter(
      (list) => list.kind !== "saved_for_later",
    );
    const savedList = snapshot.lists.find(
      (list) => list.kind === "saved_for_later" && list.role === "owner",
    );
    const savedCount =
      savedList?.itemCount ??
      snapshot.items.filter((item) => item.listId === savedList?.id).length;
    const listCounts = Object.fromEntries(
      lists.map((list) => [
        list.id,
        list.itemCount ??
          snapshot.items.filter((item) => item.listId === list.id).length,
      ]),
    );
    if (params.get("view") === "saved") {
      const appearance = await readThemivoAppearance(
        context.env.PUBLIC_STORE_DOMAIN,
        url.origin,
        context.storefront.i18n,
        context,
      );
      if (appearance?.saveForLater) {
        const saved = await readThemivoSavedCart(context);
        return {
          lists,
          listCounts,
          savedCount: saved.items.length,
          viewingSaved: true,
          selected: undefined,
          items: await hydrateThemivoItems(
            context.storefront,
            saved.items,
            saved.hiddenPrices,
            { savedForLater: true },
          ),
          suggestions: [],
          nextCursor: null,
          signedIn: Boolean(shopper?.customer),
          error: null,
        };
      }
    }
    const requestedList = params.get("list");
    const selected =
      lists.find(({ id }) => id === requestedList) ??
      lists.find(({ isDefault }) => isDefault) ??
      lists[0];
    const result = selected
      ? await readThemivoList(context, selected.id, params.get("cursor"))
      : null;
    const items = result
      ? await hydrateThemivoItems(
          context.storefront,
          result.page.items,
          result.rules.hidePrice,
        )
      : [];
    const appearance =
      !items.length && !params.has("cursor")
        ? await readThemivoAppearance(
            context.env.PUBLIC_STORE_DOMAIN,
            new URL(request.url).origin,
            context.storefront.i18n,
            context,
          )
        : null;
    const suggestions =
      appearance?.emptyCollectionId && appearance.emptySuggestions
        ? await readThemivoSuggestions(
            context.storefront,
            appearance.emptyCollectionId,
            appearance.emptySuggestions,
            [
              ...rules.hideButton,
              ...snapshot.items.map(({ productId }) => productId),
            ],
          ).catch(() => [])
        : [];
    return {
      lists,
      listCounts,
      savedCount,
      viewingSaved: false,
      selected,
      items,
      suggestions,
      nextCursor: result?.page.nextCursor,
      signedIn: Boolean(shopper?.customer),
      error: null,
    };
  } catch (error) {
    return {
      lists: [],
      listCounts: {},
      savedCount: 0,
      viewingSaved: params.get("view") === "saved",
      selected: undefined,
      items: [],
      suggestions: [],
      nextCursor: null,
      signedIn: false,
      error: themivoErrorKey(error),
    };
  }
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (!themivoEnabled(context)) {
    throw new Response(null, { status: 404 });
  }
  try {
    checkThemivoPost(request);
    const form = await request.formData();
    if (form.get("intent") === "accept") {
      throw new ThemivoError("bad_request", 400);
    }
    if (
      form.get("intent") === "move-items" ||
      form.get("intent") === "remove-items"
    ) {
      let savedListName: string | undefined;
      if (
        form.get("intent") === "move-items" &&
        (form.get("toListId") === "saved" || form.get("listId") === "saved")
      ) {
        const appearance = await readThemivoAppearance(
          context.env.PUBLIC_STORE_DOMAIN,
          new URL(request.url).origin,
          context.storefront.i18n,
          context,
        );
        if (appearance?.saveForLater) {
          if (
            !appearance.guestWishlist &&
            !(await context.customerAccount.isLoggedIn())
          ) {
            throw new ThemivoError("login_required", 401);
          }
          savedListName =
            appearance.translations["sfl.list_name"] || "Saved for later";
        }
      }
      const result = await changeThemivoWishlistPageItems(
        context,
        form,
        savedListName,
        async (items) =>
          new Map(
            (await hydrateThemivoItems(context.storefront, items, [])).map(
              (item) => [item.productId, item.resolvedVariantId],
            ),
          ),
      );
      return data(result, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }
    return data(await changeThemivoList(context, form), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const headers = new Headers({ "Cache-Control": "private, no-store" });
    if (error instanceof ThemivoError && error.retryAfter) {
      headers.set("Retry-After", error.retryAfter);
    }
    return data(
      { error: themivoErrorKey(error) },
      {
        status:
          error instanceof ThemivoError && error.status < 500
            ? error.status
            : 503,
        headers,
      },
    );
  }
}

export default function WishlistPage() {
  const wishlist = useLoaderData<typeof loader>();
  return <ThemivoWishlistPage wishlist={wishlist} />;
}
