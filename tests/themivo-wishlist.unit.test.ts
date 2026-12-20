import assert from "node:assert/strict";
import { test } from "node:test";
import type { AppLoadContext } from "react-router";
import {
  canSaveCartLineForLater,
  THEMIVO_CART_TRANSFER_ATTRIBUTE,
  type ThemivoItem,
} from "../app/types/wishlist.ts";
import {
  changeThemivoList,
  changeThemivoWishlistPageItems,
  checkThemivoPost,
  readThemivoHearts,
  readThemivoProductCount,
  readThemivoShared,
  ThemivoError,
  themivoEnabled,
  toggleThemivoHeart,
  transferThemivoCartItem,
} from "../app/utils/themivo-wishlist.server.ts";
import type * as ThemivoWishlistModule from "../app/utils/themivo-wishlist.server.ts";

const productId = "gid://shopify/Product/632910392";
const guest = "10000000-0000-4000-8000-000000000001";
const defaultList = { id: "l_default", isDefault: true, role: "owner" };
const snapshot = {
  lists: [defaultList],
  items: [{ listId: "l_default", productId: "632910392", variantId: "" }],
};
const rules = { hideButton: ["1234"], hidePrice: ["632910392"] };

function context(key?: string, customer = false, guestId?: string) {
  const session = new Map<string, string>();
  if (guestId) {
    session.set("themivoGuest", guestId);
  }
  return {
    env: { WISHLIST_API_KEY: key },
    session: {
      get: session.get.bind(session),
      set: session.set.bind(session),
      unset: session.delete.bind(session),
    },
    customerAccount: {
      isLoggedIn: async () => customer,
      graphql: async () => ({
        data: { customer: { id: "gid://shopify/Customer/9001" } },
      }),
    },
  } as unknown as AppLoadContext;
}

function form(values: Record<string, string>) {
  const result = new FormData();
  for (const [key, value] of Object.entries(values)) {
    result.set(key, value);
  }
  return result;
}

test("moving wishlist items to Saved for later uses one atomic move per item and preserves existing quantities", async (t) => {
  const ctx = context("wishlist-page-bulk-move", true);
  const list = { id: "l_saved", kind: "saved_for_later", role: "owner" };
  const entries = ["11", "22", "33"].map((variantId) => ({
    listId: defaultList.id,
    productId: "632910392",
    variantId,
  }));
  const mutations: unknown[] = [];
  const savedItems = new Map([["11", 5]]);
  const remaining = new Set(entries.map(({ variantId }) => variantId));
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const pathname = new URL(url).pathname;
    if (pathname.endsWith("/rules")) {
      return Response.json({ hideButton: [], hidePrice: [] });
    }
    if (pathname.endsWith("/wishlist")) {
      return Response.json({ lists: [defaultList, list], items: entries });
    }
    if (pathname.endsWith("/lists")) {
      return Response.json({
        lists: [
          {
            ...list,
            items: [...savedItems].map(([variantId, quantity]) => ({
              listId: list.id,
              productId: "632910392",
              variantId,
              quantity,
            })),
          },
        ],
      });
    }
    const { fromListId, toListId, variantId } = JSON.parse(
      String(init.body),
    ) as {
      fromListId: string;
      toListId: string;
      variantId: string;
    };
    assert.match(pathname, /\/customers\/9001\/items\/move$/);
    mutations.push([init.method, fromListId, toListId, variantId]);
    if (variantId === "33") {
      return Response.json({ code: "unavailable" }, { status: 503 });
    }
    if (!savedItems.has(variantId)) {
      savedItems.set(variantId, 1);
    }
    remaining.delete(variantId);
    return Response.json({ changed: true });
  });
  const move = form({
    intent: "move-items",
    listId: defaultList.id,
    toListId: "saved",
  });
  for (const { variantId } of entries) {
    move.append(
      "item",
      `${productId}:gid://shopify/ProductVariant/${variantId}`,
    );
  }
  const result = await changeThemivoWishlistPageItems(
    ctx,
    move,
    "Saved for later",
  );
  assert.equal(result.changed, 2);
  assert.ok(result.error);
  assert.deepEqual(
    [...savedItems],
    [
      ["11", 5],
      ["22", 1],
    ],
  );
  assert.deepEqual([...remaining], ["33"]);
  assert.deepEqual(
    mutations,
    ["11", "22", "33"].map((variantId) => [
      "POST",
      defaultList.id,
      list.id,
      variantId,
    ]),
  );
});

test("a product-level heart stays active after a round trip through Saved for later", async (t) => {
  const ctx = context("wishlist-product-roundtrip", true);
  const saved = { id: "l_saved", kind: "saved_for_later", role: "owner" };
  const lists = [defaultList, saved];
  const entries: ThemivoItem[] = [
    snapshot.items[0],
    { listId: saved.id, productId: "712340567", variantId: "" },
  ];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    if (path.endsWith("/rules")) {
      return Response.json(rules);
    }
    if (path.endsWith("/wishlist")) {
      return Response.json({ lists, items: entries });
    }
    if (path.endsWith("/lists")) {
      return Response.json({
        lists: [
          {
            ...saved,
            items: entries.filter((item) => item.listId === saved.id),
          },
        ],
      });
    }
    const body = JSON.parse(String(init.body)) as {
      productId: string;
      variantId?: string;
      listId: string;
      fromListId: string;
      toListId: string;
    };
    if (path.endsWith("/items/move")) {
      assert.equal(body.variantId, undefined);
      const entry = entries.find(
        ({ listId, productId, variantId }) =>
          listId === body.fromListId &&
          productId === body.productId &&
          variantId === "",
      );
      assert.ok(entry);
      entry.listId = body.toListId;
    } else if (init.method === "POST") {
      assert.equal(body.variantId, undefined);
      entries.push({
        productId: body.productId,
        listId: body.listId,
        variantId: "",
      });
    } else {
      const index = entries.findIndex(
        ({ listId, productId, variantId }) =>
          listId === body.listId &&
          productId === body.productId &&
          variantId === body.variantId,
      );
      assert.notEqual(index, -1);
      entries.splice(index, 1);
    }
    return Response.json({ changed: true });
  });

  for (const [listId, toListId] of [
    [defaultList.id, "saved"],
    ["saved", defaultList.id],
  ]) {
    assert.deepEqual(
      await changeThemivoWishlistPageItems(
        ctx,
        form({ intent: "move-items", listId, toListId, item: `${productId}:` }),
        "Saved for later",
      ),
      { changed: 1 },
    );
  }
  const result = await readThemivoHearts(ctx);
  assert.deepEqual(result.productIds, [productId]);
  assert.deepEqual(result.savedVariantIds, []);
  assert.equal(result.savedProductCount, 1);
  assert.equal(entries.filter(({ listId }) => listId === saved.id).length, 1);
});

for (const failSecond of [false, true]) {
  test(`bulk restore preserves quantities and an existing result when a later claim ${failSecond ? "fails" : "succeeds"}`, async (t) => {
    const ctx = context("wishlist-bulk-restore", true);
    const savedId = "l_saved";
    const entries = ["123", "456"].map((variantId, index) => ({
      listId: savedId,
      productId: "632910392",
      variantId,
      quantity: index + 2,
      addedAt: 100 + index,
    }));
    type Line = {
      id: string;
      merchandise: { id: string };
      sellingPlanAllocation: null;
      quantity: number;
      attributes: { key: string; value: string }[];
    };
    const lines: Line[] = [];
    const cart = () => ({ id: "cart", lines: { nodes: [...lines] } });
    Object.assign(ctx, {
      cart: {
        get: async () => (lines.length ? cart() : null),
        addLines: async (
          added: (Pick<Line, "quantity" | "attributes"> & {
            merchandiseId: string;
          })[],
        ) => {
          for (const { merchandiseId, ...line } of added) {
            lines.push({
              ...line,
              id: merchandiseId,
              merchandise: { id: merchandiseId },
              sellingPlanAllocation: null,
            });
          }
          return { cart: cart() };
        },
        clearRestoreReceipt: async (lineId: string) => {
          const line = lines.find(({ id }) => id === lineId);
          assert.ok(line);
          line.attributes = [];
          return { cart: cart() };
        },
      },
    });
    const claims: string[] = [];
    t.mock.method(
      globalThis,
      "fetch",
      async (url: string, init: RequestInit) => {
        if (url.endsWith("/lists")) {
          return Response.json({
            lists: [
              {
                id: savedId,
                kind: "saved_for_later",
                role: "owner",
                items: entries,
              },
            ],
          });
        }
        assert.equal(init.method, "DELETE");
        const { variantId } = JSON.parse(String(init.body)) as {
          variantId: string;
        };
        claims.push(variantId);
        if (failSecond && variantId === "456") {
          return Response.json({ error: "rate_limited" }, { status: 429 });
        }
        entries.splice(
          entries.findIndex((entry) => entry.variantId === variantId),
          1,
        );
        return Response.json({ changed: true });
      },
    );
    const fields = new FormData();
    for (const variantId of ["123", "123", "456"]) {
      fields.append("productId", productId);
      fields.append("variantId", `gid://shopify/ProductVariant/${variantId}`);
    }
    const result = await transferThemivoCartItem(ctx, "restore", fields);
    assert.equal(result.cart?.id, "cart");
    assert.deepEqual(claims, ["123", "456"]);
    assert.deepEqual(
      lines.map(({ quantity }) => quantity),
      failSecond ? [2] : [2, 3],
    );
    assert.equal(
      result.wishlistError,
      failSecond ? "wishlist.rateLimited" : undefined,
    );
    assert.deepEqual(
      entries.map(({ variantId }) => variantId),
      failSecond ? ["456"] : [],
    );
  });
}

test("restoring a product-only save resolves merchandise before claiming its original entry", async (t) => {
  const ctx = context("wishlist-restore-product-only", true);
  const item = {
    listId: "l_saved",
    productId: "632910392",
    variantId: "",
    quantity: 1,
    addedAt: 100,
  };
  const events: string[] = [];
  const merchandiseId = "gid://shopify/ProductVariant/123";
  const get = t.mock.fn(async () => ({ id: "cart", lines: { nodes: [] } }));
  const addLines = t.mock.fn(async (lines: { quantity: number }[]) => {
    events.push("cart");
    return {
      cart: {
        id: "cart",
        lines: {
          nodes: lines.map((line) => ({
            ...line,
            id: "line",
            merchandise: { id: merchandiseId },
            sellingPlanAllocation: null,
          })),
        },
      },
    };
  });
  const updateLines = t.mock.fn(
    async ([line]: { id: string; attributes: [] }[]) => ({
      cart: {
        id: "cart",
        lines: {
          nodes: [
            {
              ...line,
              merchandise: { id: merchandiseId },
              sellingPlanAllocation: null,
              quantity: 1,
            },
          ],
        },
      },
    }),
  );
  Object.assign(ctx, {
    cart: {
      get,
      addLines,
      clearRestoreReceipt: (id: string) =>
        updateLines([{ id, attributes: [] }]),
    },
  });
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/lists")) {
      return Response.json({
        lists: [
          {
            id: item.listId,
            kind: "saved_for_later",
            role: "owner",
            items: [item],
          },
        ],
      });
    }
    assert.equal(init.method, "DELETE");
    assert.deepEqual(JSON.parse(String(init.body)), {
      listId: item.listId,
      productId: item.productId,
      variantId: "",
    });
    events.push("claim");
    return Response.json({ changed: true });
  });
  const fields = form({ productId, variantId: "" });
  await assert.rejects(
    transferThemivoCartItem(
      ctx,
      "restore",
      fields,
      undefined,
      async () => null,
    ),
    { code: "not_found" },
  );
  assert.deepEqual(events, []);
  const result = await transferThemivoCartItem(
    ctx,
    "restore",
    fields,
    undefined,
    async (entry) => {
      assert.deepEqual(entry, item);
      events.push("resolve");
      return merchandiseId;
    },
  );
  assert.equal(result.wishlistError, undefined);
  assert.deepEqual(updateLines.mock.calls[0].arguments[0], [
    { id: "line", attributes: [] },
  ]);
  assert.deepEqual(events, ["resolve", "claim", "cart"]);
  assert.deepEqual(addLines.mock.calls[0].arguments[0], [
    {
      merchandiseId,
      quantity: 1,
      attributes: [
        {
          key: THEMIVO_CART_TRANSFER_ATTRIBUTE,
          value: JSON.stringify([
            item.listId,
            item.productId,
            "",
            item.addedAt,
          ]),
        },
      ],
    },
  ]);
});

test("moving saved items uses one Themivo operation per variant and keeps later saves", async (t) => {
  const ctx = context("wishlist-page-move-from-saved", true);
  const saved = { id: "l_saved", kind: "saved_for_later", role: "owner" };
  const target = { ...defaultList, id: "l_destination" };
  const entries = new Map(
    ["11", "22", "33"].map((variantId) => [
      variantId,
      {
        listId: saved.id,
        productId: "632910392",
        variantId,
        quantity: 5,
        addedAt: 100,
      },
    ]),
  );
  const targetQuantities = new Map([["22", 1]]);
  const writes: unknown[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const pathname = new URL(url).pathname;
    if (pathname.endsWith("/rules")) {
      return Response.json({ hideButton: [], hidePrice: [] });
    }
    if (pathname.endsWith("/wishlist")) {
      return Response.json({ lists: [defaultList, target, saved], items: [] });
    }
    if (pathname.endsWith("/lists")) {
      return Response.json({
        lists: [{ ...saved, items: [...entries.values()] }],
      });
    }
    assert.equal(pathname, "/api/v1/customers/9001/items/move");
    assert.equal(init.method, "POST");
    const payload = JSON.parse(String(init.body)) as {
      fromListId: string;
      toListId: string;
      productId: string;
      variantId: string;
    };
    writes.push(payload);
    if (payload.variantId === "33") {
      return Response.json({ changed: false });
    }
    const source = entries.get(payload.variantId);
    assert.ok(source);
    entries.delete(payload.variantId);
    if (!targetQuantities.has(payload.variantId)) {
      targetQuantities.set(payload.variantId, source.quantity);
    }
    if (payload.variantId === "11") {
      // Another worker saves this variant after Themivo commits the move.
      entries.set(payload.variantId, { ...source, quantity: 7, addedAt: 200 });
    }
    return Response.json({ changed: true });
  });
  const move = form({
    intent: "move-items",
    listId: "saved",
    toListId: target.id,
  });
  for (const { variantId } of entries.values()) {
    move.append(
      "item",
      `${productId}:gid://shopify/ProductVariant/${variantId}`,
    );
  }
  const result = await changeThemivoWishlistPageItems(
    ctx,
    move,
    "Saved for later",
  );
  assert.deepEqual(result, { changed: 2, error: "wishlist.notFound" });
  assert.deepEqual(
    writes,
    ["11", "22", "33"].map((variantId) => ({
      fromListId: saved.id,
      toListId: target.id,
      productId: "632910392",
      variantId,
    })),
  );
  assert.equal(entries.get("11")?.quantity, 7);
  assert.equal(entries.get("11")?.addedAt, 200);
  assert.equal(entries.has("22"), false);
  assert.equal(entries.get("33")?.quantity, 5);
  assert.equal(targetQuantities.get("22"), 1);
});

test("collaborators can move and remove selected items from all pages of an editable list", async (t) => {
  const shared = { id: "l_shared", role: "editor" };
  const item = { listId: shared.id, productId: "632910392", variantId: "11" };
  const selectedKey = `${productId}:gid://shopify/ProductVariant/11`;
  const calls: unknown[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (input: string, init: RequestInit) => {
      const url = new URL(input);
      const { pathname } = url;
      if (pathname.endsWith("/rules")) {
        return Response.json({ hideButton: [], hidePrice: [] });
      }
      if (pathname.endsWith("/wishlist")) {
        return Response.json({ ...snapshot, lists: [defaultList, shared] });
      }
      if (pathname.endsWith("/lists/l_shared/items")) {
        assert.equal(pathname, "/api/v1/customers/9001/lists/l_shared/items");
        const cursor = url.searchParams.get("cursor");
        calls.push(cursor);
        return cursor
          ? Response.json({ items: [item], nextCursor: null })
          : Response.json({ items: [], nextCursor: "next-page" });
      }
      calls.push([init.method, pathname, JSON.parse(String(init.body))]);
      return Response.json({ changed: true });
    },
  );
  for (const intent of ["move-items", "remove-items"]) {
    const ctx = context("collaborator-bulk-actions", true);
    // The existing product-level entry resolves to another variant.
    Object.assign(ctx, {
      storefront: {
        graphql: async () => ({
          data: {
            nodes: [
              {
                id: productId,
                selectedOrFirstAvailableVariant: {
                  id: "gid://shopify/ProductVariant/22",
                },
              },
            ],
          },
        }),
      },
    });
    assert.deepEqual(
      await changeThemivoWishlistPageItems(
        ctx,
        form({
          intent,
          listId: shared.id,
          toListId: defaultList.id,
          item: selectedKey,
        }),
        undefined,
      ),
      { changed: 1 },
    );
  }
  assert.deepEqual(calls, [
    null,
    "next-page",
    [
      "POST",
      "/api/v1/customers/9001/items/move",
      {
        productId: item.productId,
        variantId: "11",
        fromListId: shared.id,
        toListId: defaultList.id,
      },
    ],
    null,
    "next-page",
    ["DELETE", "/api/v1/customers/9001/items", item],
  ]);
});

test("bulk actions reject viewers and missing selections before writing", async (t) => {
  const viewer = { id: "l_readonly", role: "viewer" };
  const editor = { id: "l_editable", role: "editor" };
  const reads: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (input: string, init: RequestInit) => {
      const { pathname } = new URL(input);
      assert.equal(init.method, "GET");
      if (pathname.endsWith("/rules")) {
        return Response.json({ hideButton: [], hidePrice: [] });
      }
      if (pathname.endsWith("/wishlist")) {
        return Response.json({
          ...snapshot,
          lists: [defaultList, viewer, editor],
        });
      }
      reads.push(pathname);
      return Response.json({ items: [], nextCursor: null });
    },
  );
  for (const [listId, code] of [
    [viewer.id, "forbidden"],
    [editor.id, "not_found"],
  ]) {
    await assert.rejects(
      changeThemivoWishlistPageItems(
        context("collaborator-bulk-permissions", true),
        form({ intent: "remove-items", listId, item: `${productId}:` }),
        undefined,
      ),
      { code },
    );
  }
  assert.deepEqual(reads, ["/api/v1/customers/9001/lists/l_editable/items"]);
});

test("missing or blank secret keeps the native provider selected", () => {
  assert.equal(themivoEnabled(context()), false);
  assert.equal(themivoEnabled(context(" ")), false);
  assert.equal(themivoEnabled(context("test")), true);
});

test("guest first save, duplicate save and remove use the signed session identity", async (t) => {
  const ctx = context("guest-key");
  const request = t.mock.method(
    globalThis,
    "fetch",
    async (url: string, init: RequestInit) => {
      const headers = new Headers(init.headers);
      assert.equal(headers.get("Authorization"), "Bearer guest-key");
      assert.ok(url.includes(String(ctx.session.get("themivoGuest"))));
      const otherItems = [
        { listId: "l_default", productId: "632910392", variantId: "123" },
        { listId: "l_custom", productId: "632910392", variantId: "" },
      ];
      const lists = [
        defaultList,
        { id: "l_custom", isDefault: false, role: "owner" },
      ];
      if (url.endsWith("/wishlist")) {
        assert.equal(init.method, "GET");
        return Response.json({
          lists,
          items: [...snapshot.items, ...otherItems],
        });
      }

      assert.match(
        url,
        /^https:\/\/wishlist-edge\.themivo\.com\/api\/v1\/guests\/[0-9a-f-]{36}\/items$/,
      );
      const removing = init.method === "DELETE";
      assert.deepEqual(
        JSON.parse(String(init.body)),
        removing
          ? { productId: "632910392", listId: "l_default", variantId: "" }
          : { productId: "632910392" },
      );
      return Response.json({
        changed: removing,
        state: removing ? { lists, items: otherItems } : snapshot,
      });
    },
  );

  assert.deepEqual(
    (await toggleThemivoHeart(ctx, productId, "add")).productIds,
    [productId],
  );
  assert.deepEqual(
    (await toggleThemivoHeart(ctx, productId, "add")).productIds,
    [productId],
  );
  const removed = await toggleThemivoHeart(ctx, productId, "remove");
  assert.deepEqual(removed.productIds, []);
  assert.equal(removed.savedProductCount, 2);
  assert.equal(request.mock.callCount(), 4);
});

test("parallel reads share the snapshot and the next request uses its ETag", async (t) => {
  let reads = 0;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/rules")) {
      return Response.json(rules);
    }
    assert.match(url, /\/customers\/9001\/wishlist$/);
    const etag = new Headers(init.headers).get("If-None-Match");
    reads += 1;
    if (reads === 2) {
      assert.equal(etag, '"snapshot-1"');
      return new Response(null, { status: 304 });
    }
    assert.equal(etag, null);
    return Response.json(snapshot, { headers: { ETag: '"snapshot-1"' } });
  });

  const first = context("etag-key", true);
  const [left, right] = await Promise.all([
    readThemivoHearts(first),
    readThemivoHearts(first),
  ]);
  assert.deepEqual(left, right);
  assert.equal(reads, 1);
  assert.deepEqual(left.hiddenProductIds, ["gid://shopify/Product/1234"]);
  assert.deepEqual(
    (await readThemivoHearts(context("etag-key", true))).productIds,
    [productId],
  );
  assert.equal(reads, 2);
});

test("a failed sign-in merge retains the guest ID and a successful retry consumes it", async (t) => {
  let merges = 0;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/rules")) {
      return Response.json(rules);
    }
    if (url.endsWith("/merge")) {
      assert.equal(init.method, "POST");
      assert.deepEqual(JSON.parse(String(init.body)), { guestId: guest });
      merges += 1;
      return merges === 1
        ? new Response(null, { status: 503 })
        : Response.json({ state: snapshot });
    }
    assert.equal(merges, 2);
    return Response.json(snapshot);
  });

  const failure = context("merge-key", true, guest);
  assert.equal(
    (await readThemivoHearts(failure)).error,
    "errors.wishlistUnavailable",
  );
  assert.equal(failure.session.get("themivoGuest"), guest);
  const retry = context("merge-key", true, guest);
  assert.deepEqual((await readThemivoHearts(retry)).productIds, [productId]);
  assert.equal(retry.session.get("themivoGuest"), undefined);
});

test("rate limiting honors Retry-After and a cross-origin write is rejected", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      { error: { code: "rate_limited" } },
      { status: 429, headers: { "Retry-After": "8" } },
    ),
  );
  const ctx = context("rate-key", true);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await assert.rejects(
      toggleThemivoHeart(ctx, productId, "add"),
      (error) =>
        error instanceof ThemivoError &&
        error.code === "rate_limited" &&
        error.retryAfter === "8",
    );
  }
  assert.equal(request.mock.callCount(), 1);
  assert.throws(
    () =>
      checkThemivoPost(
        new Request("https://aspen.example/api/wishlist", {
          method: "POST",
          headers: { Origin: "https://other.example" },
        }),
      ),
    ThemivoError,
  );
});

test("list operations are scoped to the session shopper and public shares only expose list data", async (t) => {
  const responses = [
    ["/customers/9001/lists", "POST", { name: "Living room" }, {}],
    ["/customers/9001/lists/l_1", "PATCH", { name: "Bedroom" }, {}],
    [
      "/customers/9001/items/move",
      "POST",
      {
        productId: "632910392",
        variantId: "",
        fromListId: "l_1",
        toListId: "l_2",
      },
      {},
    ],
    [
      "/customers/9001/items",
      "DELETE",
      { productId: "632910392", variantId: "", listId: "l_1" },
      {},
    ],
    [
      "/customers/9001/lists/l_1/share",
      "POST",
      undefined,
      { token: "abc", url: "https://online.example" },
    ],
    ["/customers/9001/lists/l_1/share", "DELETE", undefined, {}],
    [
      "/customers/9001/lists/l_1/invites",
      "POST",
      undefined,
      { token: "invite" },
    ],
    ["/customers/9001/invites/invite/accept", "POST", undefined, {}],
    ["/customers/9001/lists/l_1/leave", "POST", undefined, {}],
    ["/customers/9001/lists/l_1", "DELETE", undefined, {}],
    [
      "/shared/abc?limit=24",
      "GET",
      undefined,
      {
        list: { name: "Bedroom" },
        items: { items: snapshot.items, nextCursor: null },
      },
    ],
  ];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/rules")) {
      return Response.json(rules);
    }
    const expected = responses.shift();
    assert.ok(expected);
    const [path, method, body, response] = expected;
    assert.equal(url, `https://wishlist-edge.themivo.com/api/v1${path}`);
    assert.equal(init.method, method);
    assert.deepEqual(
      init.body ? JSON.parse(String(init.body)) : undefined,
      body,
    );
    return Response.json(response);
  });

  const ctx = context("lists-key", true);
  const run = (intent: string, fields: Record<string, string> = {}) =>
    changeThemivoList(
      ctx,
      form({ intent, listId: "l_1", customerId: "ignored", ...fields }),
    );
  await run("create", { name: "Living room" });
  await run("rename", { name: "Bedroom" });
  await run("move", { productId, toListId: "l_2" });
  await run("remove", { productId });
  assert.deepEqual(await run("share"), { shareToken: "abc", listId: "l_1" });
  await run("revoke");
  assert.deepEqual(await run("invite"), {
    inviteToken: "invite",
    listId: "l_1",
  });
  await run("accept", { token: "invite" });
  await run("leave");
  await run("delete");
  assert.deepEqual(
    (await readThemivoShared(ctx, "abc", null)).page.items,
    snapshot.items,
  );
  assert.equal(responses.length, 0);
  await assert.rejects(
    changeThemivoList(
      context("lists-key", false, guest),
      form({ intent: "create", name: "Guest list" }),
    ),
    (error) => error instanceof ThemivoError && error.code === "login_required",
  );
  await assert.rejects(
    changeThemivoList(
      context("lists-key", false, guest),
      form({ intent: "accept", token: "invite" }),
    ),
    (error) => error instanceof ThemivoError && error.code === "login_required",
  );
});

test("a signed-out shopper with no session guest makes no wishlist request", async (t) => {
  const ctx = context("signed-out-key");
  const request = t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.ok(url.endsWith("/rules"));
    return Response.json(rules);
  });
  const result = await readThemivoHearts(ctx);
  assert.equal(result.authenticated, false);
  assert.equal(result.acceptsGuests, true);
  assert.deepEqual(result.productIds, []);
  assert.equal(ctx.session.get("themivoGuest"), undefined);
  assert.equal(request.mock.callCount(), 1);
});

test("feature and access errors remain distinguishable from an outage", async (t) => {
  const failures = [
    { code: "feature_disabled", status: 403 },
    { code: "forbidden", status: 403 },
    { code: "login_required", status: 401 },
  ];
  t.mock.method(globalThis, "fetch", async () => {
    const failure = failures.shift();
    if (!failure) {
      throw new Error("Network unavailable");
    }
    return Response.json(
      { error: { code: failure.code } },
      { status: failure.status },
    );
  });
  const ctx = context("error-key", false, guest);
  for (const code of [
    "feature_disabled",
    "forbidden",
    "login_required",
    "unavailable",
  ]) {
    await assert.rejects(
      toggleThemivoHeart(ctx, productId, "add"),
      (error) => error instanceof ThemivoError && error.code === code,
    );
  }
  assert.equal(ctx.session.get("themivoGuest"), guest);
});

test("variant writes use the exact variant and default wishlist; product counts come from stats", async (t) => {
  const variantId = "gid://shopify/ProductVariant/123";
  const savedVariant = {
    listId: "l_default",
    productId: "632910392",
    variantId: "123",
  };
  const savedCart = {
    id: "l_cart",
    kind: "saved_for_later",
    isDefault: false,
    role: "owner",
  };
  const savedState = {
    lists: [...snapshot.lists, savedCart],
    items: [
      ...snapshot.items,
      savedVariant,
      { ...savedVariant, variantId: "456" },
      { listId: savedCart.id, productId: "99", variantId: "111" },
    ],
  };
  let statsReads = 0;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/stats")) {
      statsReads += 1;
      return Response.json({ count: 7 });
    }
    if (url.endsWith("/wishlist")) {
      return Response.json(savedState);
    }
    if (init.method === "POST") {
      assert.deepEqual(JSON.parse(String(init.body)), {
        productId: "632910392",
        variantId: "123",
      });
      return Response.json({ changed: true, state: savedState });
    }
    assert.equal(init.method, "DELETE");
    assert.deepEqual(JSON.parse(String(init.body)), {
      productId: "632910392",
      variantId: "123",
      listId: "l_default",
    });
    return Response.json({ state: snapshot });
  });
  const ctx = context("variant-key", false, guest);
  const saved = await toggleThemivoHeart(ctx, productId, "add", variantId);
  assert.deepEqual(saved.savedVariantIds, [
    variantId,
    "gid://shopify/ProductVariant/456",
  ]);
  assert.deepEqual(saved.productIds, [productId]);
  assert.equal(saved.savedProductCount, 3);
  assert.equal(await readThemivoProductCount(ctx, productId), 7);
  const removed = await toggleThemivoHeart(ctx, productId, "remove", variantId);
  assert.deepEqual(removed.savedVariantIds, []);
  assert.deepEqual(removed.productIds, [productId]);
  assert.equal(await readThemivoProductCount(ctx, productId), 7);
  assert.equal(statsReads, 2);
});

test("product counts are cached by key and product and use a bounded upstream budget", async (t) => {
  const fetchCount = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ count: 7 }),
  );
  const ctx = context("product-count-key");
  assert.equal(await readThemivoProductCount(ctx, productId), 7);
  assert.equal(
    await readThemivoProductCount(context("product-count-key"), productId),
    7,
  );
  assert.equal(fetchCount.mock.callCount(), 1);
  for (let index = 1; index < 40; index += 1) {
    assert.equal(
      await readThemivoProductCount(ctx, `gid://shopify/Product/${index}`),
      7,
    );
  }
  assert.equal(
    await readThemivoProductCount(ctx, "gid://shopify/Product/40"),
    null,
  );
  assert.equal(await readThemivoProductCount(ctx, productId), 7);
  assert.equal(fetchCount.mock.callCount(), 40);
  assert.equal(
    await readThemivoProductCount(
      context("other-product-count-key"),
      productId,
    ),
    7,
  );
  assert.equal(fetchCount.mock.callCount(), 41);
});

for (const replaced of [false, true]) {
  test(
    replaced
      ? "save retry keeps the cart line if the saved entry was replaced"
      : "save retries one line even after a different line has been saved",
    async (t) => {
      const ctx = context("cart-save-key", false, guest);
      const line = {
        id: "cart-line",
        quantity: 2,
        merchandise: {
          id: "gid://shopify/ProductVariant/123",
          product: { id: productId },
        },
      };
      const secondLine = {
        ...line,
        id: "cart-line-2",
        merchandise: {
          ...line.merchandise,
          id: "gid://shopify/ProductVariant/124",
        },
      };
      let lines = [line, secondLine];
      const cart = () => ({ id: "cart", lines: { nodes: lines } });
      const saved: {
        productId: string;
        variantId: string;
        quantity: number;
        addedAt: number;
      }[] = [];
      let listCreated = false;
      const removal = t.mock.fn(async ([id]: string[]) => {
        const variant = id === line.id ? "123" : "124";
        assert.ok(saved.some(({ variantId }) => variantId === variant));
        if (removal.mock.callCount() === 0) {
          return { cart: cart(), userErrors: [{ message: "Retry" }] };
        }
        lines = lines.filter((item) => item.id !== id);
        return { cart: cart() };
      });
      Object.assign(ctx, {
        cart: { get: async () => cart(), removeLines: removal },
      });
      t.mock.method(
        globalThis,
        "fetch",
        async (url: string, init: RequestInit) => {
          if (url.endsWith("/rules")) {
            return Response.json(rules);
          }
          if (url.endsWith("/lists") && init.method === "GET") {
            return Response.json({
              lists: listCreated
                ? [
                    {
                      id: "l_cart",
                      kind: "saved_for_later",
                      role: "owner",
                      items: saved,
                    },
                  ]
                : [],
            });
          }
          if (url.endsWith("/lists")) {
            assert.deepEqual(JSON.parse(String(init.body)), {
              name: "Saved for later",
              kind: "saved_for_later",
            });
            listCreated = true;
            return Response.json({ listId: "l_cart" });
          }
          const variant = saved.length ? "124" : "123";
          assert.deepEqual(JSON.parse(String(init.body)), {
            listId: "l_cart",
            productId: "632910392",
            variantId: variant,
            quantity: 2,
          });
          assert.ok(!saved.some(({ variantId }) => variantId === variant));
          saved.push({
            productId: "632910392",
            variantId: variant,
            quantity: 2,
            addedAt: saved.length + 1,
          });
          return Response.json({ changed: true });
        },
      );
      const save = (lineId = line.id) =>
        transferThemivoCartItem(ctx, "save", form({ lineId }));
      await assert.rejects(
        save,
        (error) =>
          error instanceof ThemivoError &&
          error.code === "cart_transfer_incomplete",
      );
      assert.deepEqual((await save(secondLine.id)).cart?.lines?.nodes, [line]);
      if (replaced) {
        saved[0].addedAt += 10;
        await assert.rejects(
          save(),
          (error) =>
            error instanceof ThemivoError &&
            error.code === "cart_item_already_saved",
        );
        assert.deepEqual(lines, [line]);
        assert.equal(removal.mock.callCount(), 2);
        return;
      }
      assert.deepEqual((await save()).cart?.lines?.nodes, []);
      assert.equal(saved.length, 2);
      assert.equal(removal.mock.callCount(), 3);
    },
  );
}

for (const scenario of ["entry", "list version", "replaced entry"] as const) {
  test(`save retries after a temporary failure reading the saved list: ${scenario}`, async (t) => {
    const ctx = context(`save-list-read-${scenario}`, false, guest);
    const line = {
      id: "cart-line",
      quantity: 2,
      merchandise: {
        id: "gid://shopify/ProductVariant/123",
        product: { id: productId },
      },
    };
    const identity = {
      listId: "l_cart",
      productId: "632910392",
      variantId: "123",
    };
    let saved: ThemivoItem | undefined;
    let version = 1;
    let listReads = 0;
    let lines = [line];
    const cart = () => ({ id: "cart", lines: { nodes: lines } });
    const removeLines = t.mock.fn(async () => {
      lines = [];
      return { cart: cart() };
    });
    Object.assign(ctx, { cart: { get: async () => cart(), removeLines } });
    const list = () => ({
      id: identity.listId,
      version,
      kind: "saved_for_later",
      role: "owner",
    });
    const add = t.mock.fn(() => {
      saved = { ...identity, addedAt: 100, quantity: 2 };
      version += 1;
      return Response.json({
        changed: true,
        state: {
          lists: [list()],
          items: [scenario === "entry" ? saved : identity],
        },
      });
    });
    t.mock.method(
      globalThis,
      "fetch",
      async (url: string, init: RequestInit) => {
        if (url.endsWith("/rules")) {
          return Response.json(rules);
        }
        if (url.endsWith("/lists")) {
          listReads += 1;
          if (listReads === 2) {
            return Response.json({ code: "unavailable" }, { status: 503 });
          }
          return Response.json({
            lists: [{ ...list(), items: saved ? [saved] : [] }],
          });
        }
        assert.ok(url.endsWith("/items"));
        assert.equal(init.method, "POST");
        return add();
      },
    );

    const save = () =>
      transferThemivoCartItem(ctx, "save", form({ lineId: line.id }));
    await assert.rejects(save, { code: "cart_transfer_incomplete" });
    assert.deepEqual(lines, [line]);
    assert.ok(saved);
    if (scenario === "replaced entry") {
      saved.addedAt = 200;
      version += 2;
      await assert.rejects(save, { code: "cart_item_already_saved" });
      assert.equal(removeLines.mock.callCount(), 0);
      assert.deepEqual(lines, [line]);
    } else {
      if (scenario === "entry") {
        version += 1;
      }
      assert.deepEqual(await save(), {
        cart: { id: "cart", lines: { nodes: [] } },
      });
      assert.equal(removeLines.mock.callCount(), 1);
      assert.equal(ctx.session.get("themivoPendingCartSave"), undefined);
    }
    assert.equal(add.mock.callCount(), 1);
  });
}

for (const scenario of [
  "already saved",
  "same quantity",
  "saved concurrently",
  "unconfirmed",
  "wrong quantity",
]) {
  test(`save retains the cart line when the saved quantity cannot be attributed to this transfer: ${scenario}`, async (t) => {
    const ctx = context(`duplicate-${scenario}`, false, guest);
    const line = {
      id: "cart-line",
      quantity: 2,
      merchandise: {
        id: "gid://shopify/ProductVariant/123",
        product: { id: productId },
      },
    };
    const duplicate = {
      productId: "632910392",
      variantId: "123",
      quantity: scenario === "same quantity" ? 2 : 1,
      addedAt: 12345,
    };
    const other = { ...duplicate, variantId: "456" };
    const previouslySaved =
      scenario === "already saved" || scenario === "same quantity";
    const saved = previouslySaved ? [other, duplicate] : [other];
    const cart = { id: "cart", lines: { nodes: [line] } };
    const removal = t.mock.fn(async () => ({
      cart: { ...cart, lines: { nodes: [] } },
    }));
    Object.assign(ctx, {
      cart: { get: async () => cart, removeLines: removal },
    });
    const add = t.mock.fn(() => {
      if (scenario === "saved concurrently" || scenario === "wrong quantity") {
        saved.push(duplicate);
      }
      return Response.json({ changed: scenario === "wrong quantity" });
    });
    t.mock.method(
      globalThis,
      "fetch",
      async (url: string, init: RequestInit) => {
        if (url.endsWith("/rules")) {
          return Response.json(rules);
        }
        if (url.endsWith("/lists") && init.method === "GET") {
          return Response.json({
            lists: [
              {
                id: "l_cart",
                kind: "saved_for_later",
                role: "owner",
                items: saved,
              },
            ],
          });
        }
        assert.equal(init.method, "POST");
        assert.ok(url.endsWith("/items"));
        return add();
      },
    );

    const expectedError =
      scenario === "unconfirmed" || scenario === "wrong quantity"
        ? "cart_transfer_incomplete"
        : "cart_item_already_saved";
    await assert.rejects(
      transferThemivoCartItem(ctx, "save", form({ lineId: line.id })),
      (error) => error instanceof ThemivoError && error.code === expectedError,
    );
    assert.equal(removal.mock.callCount(), 0);
    assert.deepEqual(cart.lines.nodes, [line]);
    assert.deepEqual(
      saved,
      scenario === "unconfirmed" ? [other] : [other, duplicate],
    );
    assert.equal(add.mock.callCount(), previouslySaved ? 0 : 1);
  });
}

for (const scenario of [
  "success",
  "stale quantity",
  "changed before save",
  "quantity changed",
  "new line in group",
  "entry replaced",
  "receipt missing",
  "removal unconfirmed",
]) {
  test(`saving a grouped cart row: ${scenario}`, async (t) => {
    const ctx = context(`save-grouped-cart-row-${scenario}`, false, guest);
    const variantId = "gid://shopify/ProductVariant/123";
    const regular = {
      id: "regular",
      quantity: 1,
      merchandise: { id: variantId, product: { id: productId } },
      attributes: [],
      sellingPlanAllocation: null,
    };
    const restored = {
      ...regular,
      id: "restored",
      quantity: 2,
      attributes: [{ key: THEMIVO_CART_TRANSFER_ATTRIBUTE, value: "receipt" }],
    };
    const personalized = {
      ...regular,
      id: "personalized",
      attributes: [{ key: "Engraving", value: "Name" }],
    };
    const cart = {
      id: "cart",
      lines: { nodes: [regular, restored, personalized] },
    };
    const updated = { ...cart, lines: { nodes: [personalized] } };
    const changed = {
      ...cart,
      lines: {
        nodes:
          scenario === "new line in group"
            ? [regular, restored, personalized, { ...regular, id: "new-line" }]
            : [{ ...regular, quantity: 2 }, restored, personalized],
      },
    };
    let liveCart = cart;
    const saved: ThemivoItem[] = [];
    let listReads = 0;
    let writes = 0;
    const removeLines = t.mock.fn(async () => {
      if (
        scenario === "removal unconfirmed" &&
        removeLines.mock.callCount() === 0
      ) {
        throw new Error("Shopify connection interrupted");
      }
      liveCart = updated;
      return { cart: updated };
    });
    Object.assign(ctx, {
      cart: {
        get: async () => {
          if (scenario === "entry replaced" && listReads >= 2) {
            saved[0] = { ...saved[0], addedAt: 54321, quantity: 7 };
          }
          return liveCart;
        },
        removeLines,
      },
    });
    t.mock.method(
      globalThis,
      "fetch",
      async (url: string, init: RequestInit) => {
        if (url.endsWith("/rules")) {
          return Response.json(rules);
        }
        if (url.endsWith("/lists") && init.method === "GET") {
          listReads += 1;
          if (scenario === "changed before save") {
            liveCart = changed;
          }
          return Response.json({
            lists: [
              {
                id: "l_cart",
                kind: "saved_for_later",
                role: "owner",
                items: saved,
              },
            ],
          });
        }
        assert.ok(url.endsWith("/items"));
        const item = JSON.parse(String(init.body));
        assert.equal(init.method, "POST");
        writes += 1;
        assert.deepEqual(item, {
          listId: "l_cart",
          productId: "632910392",
          variantId: "123",
          quantity: 3,
        });
        saved.push({ ...item, addedAt: 12345 });
        if (
          writes === 1 &&
          (scenario === "quantity changed" ||
            scenario === "new line in group" ||
            scenario === "entry replaced" ||
            scenario === "receipt missing")
        ) {
          liveCart = changed;
        }
        return Response.json({
          changed: true,
          ...(scenario !== "receipt missing" && { state: { items: saved } }),
        });
      },
    );
    const save = (cartQuantity?: string) =>
      transferThemivoCartItem(
        ctx,
        "save",
        form({
          lineId: regular.id,
          variantId,
          ...(cartQuantity && { cartQuantity }),
        }),
      );
    if (scenario === "stale quantity") {
      assert.deepEqual(await save("2"), {
        cart,
        wishlistError: "wishlist.cartChangedDuringSave",
      });
      assert.equal(listReads, 0);
      assert.equal(writes, 0);
      assert.equal(removeLines.mock.callCount(), 0);
      assert.deepEqual(await save("3"), { cart: updated });
      return;
    }
    if (scenario === "changed before save") {
      assert.deepEqual(await save("3"), {
        cart: changed,
        wishlistError: "wishlist.cartChangedDuringSave",
      });
      assert.equal(writes, 0);
      assert.equal(saved.length, 0);
      assert.equal(removeLines.mock.callCount(), 0);
      return;
    }
    if (
      scenario === "quantity changed" ||
      scenario === "new line in group" ||
      scenario === "entry replaced" ||
      scenario === "receipt missing"
    ) {
      assert.deepEqual(await save("3"), {
        cart: changed,
        wishlistError: "wishlist.cartTransferIncomplete",
      });
      assert.equal(writes, 1);
      assert.equal(removeLines.mock.callCount(), 0);
      assert.equal(saved.length, 1);
      assert.equal(saved[0].quantity, scenario === "entry replaced" ? 7 : 3);
      assert.equal(
        saved[0].addedAt,
        scenario === "entry replaced" ? 54321 : 12345,
      );
      assert.ok(ctx.session.get("themivoPendingCartSave"));
      if (scenario !== "quantity changed") {
        return;
      }
      liveCart = cart;
    }
    if (scenario === "removal unconfirmed") {
      await assert.rejects(save, { code: "cart_transfer_incomplete" });
      assert.equal(saved.length, 1);
    }
    assert.deepEqual(await save(), { cart: updated });
    assert.deepEqual(removeLines.mock.calls.at(-1)?.arguments, [
      ["regular", "restored"],
    ]);
    assert.equal(saved.length, 1);
    assert.equal(saved[0].quantity, 3);
    assert.equal(writes, 1);
    assert.equal(ctx.session.get("themivoPendingCartSave"), undefined);
  });
}

test("save leaves unsupported cart lines in place without writing to Themivo", async (t) => {
  const ctx = context("unsupported-cart-save", false, guest);
  const line = {
    id: "cart-line",
    quantity: 1,
  };
  const unsupported = [
    { ...line, quantity: 0 },
    { ...line, quantity: 1.5 },
    { ...line, quantity: 1000 },
    { ...line, sellingPlanAllocation: { sellingPlan: { id: "plan" } } },
    { ...line, attributes: [{ key: "Engraving" }] },
  ];
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Unexpected Themivo request");
  });
  const removeLines = t.mock.fn();
  for (const item of unsupported) {
    assert.equal(canSaveCartLineForLater(item), false);
    const cart = { id: "cart", lines: { nodes: [item] } };
    Object.assign(ctx, { cart: { get: async () => cart, removeLines } });
    assert.deepEqual(
      await transferThemivoCartItem(ctx, "save", form({ lineId: item.id })),
      { cart },
    );
  }
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(removeLines.mock.callCount(), 0);
  assert.equal(
    canSaveCartLineForLater({
      ...line,
      quantity: 999,
      attributes: [{ key: THEMIVO_CART_TRANSFER_ATTRIBUTE }],
    }),
    true,
  );
});

// Separate module URLs give each simulated worker its own cartTransfers map.
async function restoreWorker(name: string) {
  return (await import(
    new URL(
      `../app/utils/themivo-wishlist.server.ts?restore-worker=${name}`,
      import.meta.url,
    ).href
  )) as typeof ThemivoWishlistModule;
}

for (const scenario of [
  "concurrent",
  "concurrent-partial",
  "concurrent-partial-with-existing",
  "concurrent-add-and-restore",
  "single-unit-stock-limit",
  "single-unit-out-of-stock",
  "single-unit-rejected-with-cart",
  "single-unit-unconfirmed-with-cart",
  "tracked-multiple",
  "rejected",
  "rejected-null",
  "partial",
  "throws",
  "delete-fails",
  "claim-lost",
  "malformed",
  "compensation-fails",
  "legacy",
] as const) {
  test(`restore claims through Themivo before cart writes: ${scenario}`, async (t) => {
    const workers = await Promise.all([
      restoreWorker(`${scenario}-a`),
      restoreWorker(`${scenario}-b`),
    ]);
    assert.notEqual(
      workers[0].transferThemivoCartItem,
      workers[1].transferThemivoCartItem,
    );
    const variantId = "gid://shopify/ProductVariant/123";
    const singleUnit =
      scenario === "concurrent-add-and-restore" ||
      scenario.startsWith("single-unit-");
    const item = {
      productId: "632910392",
      variantId: "123",
      quantity: singleUnit ? 1 : 2,
      addedAt: 123456,
    };
    let saved: typeof item | null = { ...item };
    const concurrent = scenario.startsWith("concurrent");
    const partial =
      scenario === "partial" || scenario.startsWith("concurrent-partial");
    let claimed = false;
    let deletes = 0;
    let releaseCompensation!: () => void;
    const compensated = new Promise<void>((resolve) => {
      releaseCompensation = resolve;
    });
    let reads = 0;
    let release!: () => void;
    const bothRead = new Promise<void>((resolve) => {
      release = resolve;
    });
    const events: string[] = [];
    const marker = JSON.stringify([
      "l_cart",
      item.productId,
      item.variantId,
      item.addedAt,
    ]);
    let lines: {
      id: string;
      merchandise: { id: string };
      sellingPlanAllocation: { sellingPlan: { id: string } } | null;
      quantity: number;
      attributes: { key: string; value: string }[];
    }[] = [];
    const hasExisting =
      singleUnit ||
      scenario === "tracked-multiple" ||
      scenario === "concurrent-partial-with-existing";
    if (hasExisting) {
      lines.push({
        id: "regular",
        merchandise: { id: variantId },
        sellingPlanAllocation: null,
        quantity: 1,
        attributes: [],
      });
      lines.push({
        id: "personalized",
        merchandise: { id: variantId },
        sellingPlanAllocation: null,
        quantity: 1,
        attributes: [{ key: "engraving", value: "Sample" }],
      });
      lines.push({
        id: "subscription",
        merchandise: { id: variantId },
        sellingPlanAllocation: { sellingPlan: { id: "plan" } },
        quantity: 1,
        attributes: [],
      });
    }
    if (scenario === "legacy") {
      lines = [
        {
          id: "line",
          merchandise: { id: variantId },
          sellingPlanAllocation: null,
          quantity: 2,
          attributes: [{ key: THEMIVO_CART_TRANSFER_ATTRIBUTE, value: marker }],
        },
      ];
    }
    const cart = () => structuredClone({ id: "cart", lines: { nodes: lines } });
    const addLines = t.mock.fn(
      async (
        items: {
          quantity: number;
          attributes?: { key: string; value: string }[];
        }[],
      ) => {
        if (!concurrent) {
          assert.equal(claimed, true);
        }
        events.push("add");
        if (
          scenario === "single-unit-stock-limit" ||
          scenario === "single-unit-out-of-stock"
        ) {
          assert.equal(items[0].attributes, undefined);
          return {
            cart: cart(),
            warnings: [
              {
                code:
                  scenario === "single-unit-out-of-stock"
                    ? "MERCHANDISE_OUT_OF_STOCK"
                    : "MERCHANDISE_NOT_ENOUGH_STOCK",
                target: "regular",
              },
            ],
          };
        }
        if (scenario === "single-unit-rejected-with-cart") {
          assert.equal(items[0].attributes, undefined);
          return {
            cart: cart(),
            userErrors: [
              {
                code: "INVALID_MERCHANDISE_LINE",
                field: ["lines", "0", "merchandiseId"],
                message: "The merchandise does not exist.",
              },
            ],
          };
        }
        if (scenario === "single-unit-unconfirmed-with-cart") {
          assert.equal(items[0].attributes, undefined);
          lines[0].quantity += 1;
          return {
            cart: cart(),
            userErrors: [{ message: "Unable to confirm cart update" }],
          };
        }
        if (scenario === "throws") {
          lines.push({
            ...items[0],
            attributes: items[0].attributes ?? [],
            id: "line",
            merchandise: { id: variantId },
            sellingPlanAllocation: null,
            quantity: items[0].quantity,
          });
          throw new Error("Connection lost after Shopify accepted the line");
        }
        if (scenario === "rejected-null") {
          return { cart: null, userErrors: [{ message: "Invalid variant" }] };
        }
        if (scenario === "rejected" || scenario === "compensation-fails") {
          return { cart: cart(), userErrors: [{ message: "Sold out" }] };
        }
        const accepted = partial ? 1 : items[0].quantity;
        const existing = lines.find(
          (line) =>
            !line.sellingPlanAllocation &&
            JSON.stringify(line.attributes) ===
              JSON.stringify(items[0].attributes ?? []),
        );
        // An independent Add to bag lands after the restore has read the cart.
        if (scenario === "concurrent-add-and-restore") {
          assert.ok(existing);
          assert.equal(items[0].attributes, undefined);
          existing.quantity += 1;
        }
        if (existing) {
          existing.quantity += accepted;
        } else {
          lines.push({
            ...items[0],
            attributes: items[0].attributes ?? [],
            id: lines.some(({ id }) => id === "line") ? "line-retry" : "line",
            merchandise: { id: variantId },
            sellingPlanAllocation: null,
            quantity: accepted,
          });
        }
        return { cart: cart() };
      },
    );
    const updateLines = t.mock.fn(
      async (
        updates: {
          id: string;
          quantity?: number;
          attributes?: { key: string; value: string }[];
        }[],
      ) => {
        assert.equal(claimed, true);
        for (const update of updates) {
          const line = lines.find((entry) => entry.id === update.id);
          assert.ok(line);
          if (update.quantity === 0) {
            lines = lines.filter(({ id }) => id !== line.id);
            continue;
          }
          line.quantity = update.quantity ?? line.quantity;
          line.attributes = update.attributes ?? line.attributes;
        }
        return { cart: cart() };
      },
    );
    const contexts = [
      context(`restore-${scenario}`, false, guest),
      context(`restore-${scenario}`, false, guest),
    ];
    for (const ctx of contexts) {
      Object.assign(ctx, {
        cart: {
          get: async () => cart(),
          addLines,
          updateLines,
          clearRestoreReceipt: (id: string) =>
            updateLines([{ id, attributes: [] }]),
        },
      });
    }
    t.mock.method(
      globalThis,
      "fetch",
      async (url: string, init: RequestInit) => {
        if (url.endsWith("/lists")) {
          const snapshotItem = saved && { ...saved };
          if (concurrent && reads < 2) {
            reads += 1;
            if (reads === 2) {
              release();
            }
            await bothRead;
          }
          return Response.json({
            lists: [
              {
                id: "l_cart",
                kind: "saved_for_later",
                role: "owner",
                items: snapshotItem ? [snapshotItem] : [],
              },
            ],
          });
        }
        assert.ok(url.endsWith("/items"));
        const body = JSON.parse(String(init.body)) as {
          listId: string;
          productId: string;
          variantId: string;
          quantity?: number;
        };
        assert.deepEqual(
          { ...body, quantity: undefined },
          {
            listId: "l_cart",
            productId: item.productId,
            variantId: item.variantId,
            quantity: undefined,
          },
        );
        if (init.method === "DELETE") {
          events.push("delete");
          deletes += 1;
          if (concurrent && partial && deletes === 2) {
            await compensated;
          }
          if (scenario === "delete-fails") {
            return new Response(null, { status: 503 });
          }
          if (scenario === "malformed") {
            return Response.json({});
          }
          const changed = scenario !== "claim-lost" && saved !== null;
          if (changed) {
            saved = null;
            claimed = true;
          }
          return Response.json({ changed });
        }
        assert.equal(init.method, "POST");
        events.push("compensate");
        assert.equal(body.quantity, partial || singleUnit ? 1 : 2);
        if (scenario === "compensation-fails") {
          return new Response(null, { status: 503 });
        }
        saved = { ...item, quantity: body.quantity ?? 1, addedAt: 654321 };
        releaseCompensation();
        return Response.json({ changed: true });
      },
    );
    const restore = (i: number) =>
      workers[i].transferThemivoCartItem(
        contexts[i],
        "restore",
        form({ productId, variantId }),
      );
    if (scenario === "delete-fails") {
      await assert.rejects(
        () => restore(0),
        (e) => e instanceof Error && e.message === "unavailable",
      );
      assert.equal(addLines.mock.callCount(), 0);
      assert.equal(saved?.quantity, 2);
      return;
    }
    const results = concurrent
      ? await Promise.all([restore(0), restore(1)])
      : [await restore(0)];
    if (
      scenario === "single-unit-stock-limit" ||
      scenario === "single-unit-out-of-stock" ||
      scenario === "single-unit-rejected-with-cart"
    ) {
      assert.equal(saved?.quantity, 1);
      assert.equal(lines[0].quantity, 1);
      assert.deepEqual(events, ["delete", "add", "compensate"]);
      assert.equal(results[0].wishlistError, "wishlist.cartTransferIncomplete");
    } else if (scenario === "single-unit-unconfirmed-with-cart") {
      assert.equal(saved, null);
      assert.equal(lines[0].quantity, 2);
      assert.deepEqual(events, ["delete", "add"]);
      assert.equal(results[0].wishlistError, "wishlist.cartTransferIncomplete");
      await restore(0);
      assert.equal(addLines.mock.callCount(), 1);
    } else if (hasExisting) {
      assert.equal(saved, null);
      assert.equal(addLines.mock.callCount(), 1);
      assert.equal(updateLines.mock.callCount(), partial ? 1 : 0);
      assert.deepEqual(
        lines.map(({ id, quantity }) => [id, quantity]),
        singleUnit
          ? [
              ["regular", 3],
              ["personalized", 1],
              ["subscription", 1],
            ]
          : [
              ["regular", 1],
              ["personalized", 1],
              ["subscription", 1],
              ["line", 2],
            ],
      );
      assert.equal(
        results.filter((result) => result.wishlistError).length,
        partial ? 1 : 0,
      );
      await restore(0);
      assert.equal(addLines.mock.callCount(), 1);
    } else if (concurrent || scenario === "legacy") {
      assert.equal(lines[0]?.quantity, 2);
      assert.equal(saved, null);
      assert.equal(addLines.mock.callCount(), scenario === "legacy" ? 0 : 1);
      if (scenario === "concurrent-partial") {
        assert.equal(updateLines.mock.callCount(), 2);
        assert.equal(
          results.filter((result) => result.wishlistError).length,
          1,
        );
      } else {
        assert.ok(results.every((result) => !result.wishlistError));
      }
      await restore(0); // Retry after the saved entry is gone must not add again.
      assert.equal(lines[0]?.quantity, 2);
      assert.deepEqual(lines[0].attributes, []);
      if (scenario === "concurrent") {
        // A later Wishlist Add to bag uses the ordinary, unattributed line.
        await addLines([{ quantity: 1, attributes: [] }]);
        assert.equal(lines.length, 1);
        assert.equal(lines[0].quantity, 3);
      }
    } else if (scenario === "claim-lost" || scenario === "malformed") {
      assert.equal(addLines.mock.callCount(), 0);
      assert.equal(
        results[0].wishlistError,
        scenario === "malformed"
          ? "wishlist.cartTransferIncomplete"
          : undefined,
      );
    } else {
      assert.equal(results[0].wishlistError, "wishlist.cartTransferIncomplete");
      if (scenario === "throws" || scenario === "compensation-fails") {
        assert.equal(saved, null);
        if (scenario === "throws") {
          assert.deepEqual(events, ["delete", "add"]);
          assert.equal(lines[0].quantity, 2);
          await restore(0);
          assert.equal(addLines.mock.callCount(), 1);
        }
      } else {
        assert.equal((lines[0]?.quantity ?? 0) + (saved?.quantity ?? 0), 2);
        assert.deepEqual(events, ["delete", "add", "compensate"]);
        // A new snapshot after compensation uses a fresh marker and only the remainder.
        if (scenario === "partial") {
          assert.equal((await restore(0)).wishlistError, undefined);
          assert.equal(
            lines.reduce((sum, line) => sum + line.quantity, 0),
            2,
          );
          assert.equal(saved, null);
        }
      }
    }
  });
}

for (const direction of ["to-saved", "from-saved", "wishlist", "editor"]) {
  test(`Move ${direction} leaves the source intact if a differently keyed match disappears`, async (t) => {
    const ctx = context(`move-alias-${direction}`, true);
    const fromSaved = direction === "from-saved";
    const toSaved = direction === "to-saved";
    const source = {
      id: "l_source",
      kind: fromSaved ? "saved_for_later" : "wishlist",
      role: "owner",
    };
    const target = {
      id: "l_target",
      kind: toSaved ? "saved_for_later" : "wishlist",
      role: direction === "editor" ? "editor" : "owner",
    };
    const sourceItems = [
      { listId: source.id, productId: "1", variantId: "" },
      { listId: source.id, productId: "2", variantId: "22" },
      { listId: source.id, productId: "3", variantId: "33" },
      { listId: source.id, productId: "4", variantId: "44" },
    ];
    const existing = ["11", "", "", "44"].map((variantId, i) => ({
      listId: target.id,
      productId: String(i + 1),
      variantId,
      quantity: 5,
    }));
    const writes: string[] = [];
    const lookups: string[][] = [];
    Object.assign(ctx, {
      storefront: {
        graphql: async (
          _query: unknown,
          { variables }: { variables: { ids: string[] } },
        ) => {
          lookups.push(variables.ids);
          existing.length = 0;
          return {
            data: {
              nodes: ["11", "22", "34"].map((id, i) => ({
                id: `gid://shopify/Product/${i + 1}`,
                selectedOrFirstAvailableVariant: {
                  id: `gid://shopify/ProductVariant/${id}`,
                },
              })),
            },
          };
        },
      },
    });
    t.mock.method(
      globalThis,
      "fetch",
      async (input: string, init: RequestInit) => {
        const url = new URL(input);
        if (url.pathname.endsWith("/rules")) {
          return Response.json({ hideButton: [], hidePrice: [] });
        }
        if (url.pathname.endsWith("/wishlist")) {
          return Response.json({
            lists: [source, target],
            items: [
              ...sourceItems,
              ...(target.role === "owner" ? existing : []),
            ],
          });
        }
        if (url.pathname.endsWith("/lists")) {
          return Response.json({
            lists: [
              { ...source, items: sourceItems },
              { ...target, items: existing },
            ],
          });
        }
        if (url.pathname.endsWith("/lists/l_target/items")) {
          return Response.json(
            url.searchParams.has("cursor")
              ? { items: existing, nextCursor: null }
              : { items: [], nextCursor: "next" },
          );
        }
        const body = JSON.parse(String(init.body)) as Record<string, string>;
        writes.push(
          [
            init.method,
            url.pathname.split("/").pop(),
            body.listId ?? body.fromListId,
            body.productId,
            body.variantId ?? "",
          ].join(":"),
        );
        return Response.json({ changed: true });
      },
    );
    const move = form({
      intent: "move-items",
      listId: fromSaved ? "saved" : source.id,
      toListId: toSaved ? "saved" : target.id,
    });
    for (const item of sourceItems) {
      move.append(
        "item",
        `gid://shopify/Product/${item.productId}:${
          item.variantId ? `gid://shopify/ProductVariant/${item.variantId}` : ""
        }`,
      );
    }
    assert.deepEqual(await changeThemivoWishlistPageItems(ctx, move, "Saved"), {
      changed: 0,
      error: "wishlist.moveVariantConflict",
    });
    assert.deepEqual(writes, []);
    assert.equal(lookups.length, 1);
    assert.deepEqual(
      lookups[0].sort(),
      ["1", "2", "3"].map((id) => `gid://shopify/Product/${id}`),
    );
  });
}

for (const resolved of [true, false]) {
  test(`bulk move of two aliases into an empty list (resolved: ${resolved})`, async (t) => {
    const ctx = context(`move-bulk-alias-${resolved}`, true);
    const destination = { ...defaultList, id: "l_new", isDefault: false };
    const variantId = "gid://shopify/ProductVariant/11";
    const writes: string[] = [];
    Object.assign(ctx, {
      storefront: {
        graphql: async () => ({
          data: {
            nodes: [
              resolved
                ? {
                    id: productId,
                    selectedOrFirstAvailableVariant: { id: variantId },
                  }
                : null,
            ],
          },
        }),
      },
    });
    t.mock.method(
      globalThis,
      "fetch",
      async (url: string, init: RequestInit) => {
        if (url.endsWith("/rules")) {
          return Response.json({ hideButton: [], hidePrice: [] });
        }
        if (url.endsWith("/wishlist")) {
          return Response.json({
            lists: [defaultList, destination],
            items: [
              snapshot.items[0],
              { ...snapshot.items[0], variantId: "11" },
            ],
          });
        }
        writes.push(init.method ?? "");
        return Response.json({ changed: true });
      },
    );
    const move = form({
      intent: "move-items",
      listId: defaultList.id,
      toListId: destination.id,
      item: `${productId}:`,
    });
    move.append("item", `${productId}:${variantId}`);
    const result = await changeThemivoWishlistPageItems(ctx, move, undefined);
    assert.deepEqual(
      result,
      resolved
        ? { changed: 1, error: "wishlist.moveVariantConflict" }
        : { changed: 0, error: "errors.wishlistUnavailable" },
    );
    assert.deepEqual(writes, resolved ? ["POST"] : []);
  });
}

test("Saved for later bulk delete is limited to the selected entries in the owned saved list", async (t) => {
  const ctx = context("saved-bulk-delete", true);
  const saved = { id: "l_saved", kind: "saved_for_later", role: "owner" };
  const selected = [
    { listId: saved.id, productId: "632910392", variantId: "", quantity: 2 },
    { listId: saved.id, productId: "632910392", variantId: "11", quantity: 3 },
  ];
  const writes: unknown[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/rules")) {
      return Response.json({ hideButton: [], hidePrice: [] });
    }
    if (url.endsWith("/wishlist")) {
      return Response.json({
        lists: [defaultList, saved],
        items: snapshot.items,
      });
    }
    if (url.endsWith("/lists")) {
      return Response.json({
        lists: [
          {
            ...saved,
            items: [...selected, { ...selected[0], variantId: "33" }],
          },
        ],
      });
    }
    assert.match(url, /\/customers\/9001\/items$/);
    assert.equal(init.method, "DELETE");
    writes.push(JSON.parse(String(init.body)));
    return Response.json({ changed: true });
  });
  const request = form({
    intent: "remove-items",
    listId: "saved",
    item: `${productId}:`,
  });
  request.append("item", `${productId}:gid://shopify/ProductVariant/11`);
  request.append("item", `${productId}:gid://shopify/ProductVariant/99`);
  await assert.rejects(
    changeThemivoWishlistPageItems(ctx, request, "Saved"),
    (error) => error instanceof ThemivoError && error.status === 404,
  );
  assert.deepEqual(writes, []);
  request.delete("item");
  request.append("item", `${productId}:`);
  request.append("item", `${productId}:gid://shopify/ProductVariant/11`);
  assert.deepEqual(
    await changeThemivoWishlistPageItems(ctx, request, "Saved"),
    { changed: 2 },
  );
  assert.deepEqual(
    writes,
    selected.map(({ listId, productId: pid, variantId }) => ({
      listId,
      productId: pid,
      variantId,
    })),
  );
});
