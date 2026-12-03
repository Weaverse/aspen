import assert from "node:assert/strict";
import test from "node:test";
import { handleUcpDiscovery } from "../app/.server/ucp";

const storefront = "https://aspen.example";
const oxygen = "https://shop-test.o2.myshopify.dev";
const discovery = "/.well-known/ucp";

test("UCP discovery uses the configured Oxygen origin for GET and HEAD", async (t) => {
  const profile = { ucp: { version: "2026-08-25" } };
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    async (url: URL, init: RequestInit) => {
      assert.equal(url.href, oxygen + discovery);
      assert.equal(init.redirect, "manual");
      assert.deepEqual(
        [...new Headers(init.headers)],
        [
          ["accept", "application/json"],
          ["if-none-match", '"profile"'],
        ],
      );
      return new Response(
        init.method === "HEAD" ? null : JSON.stringify(profile),
        {
          headers: {
            "content-type": "application/json",
            etag: '"profile"',
            "set-cookie": "upstream-session=private",
          },
        },
      );
    },
  );
  for (const method of ["GET", "HEAD"]) {
    const response = await handleUcpDiscovery(
      new Request(storefront + discovery + "?source=agent", {
        method,
        headers: {
          "if-none-match": '"profile"',
          cookie: "session=private",
          authorization: "Bearer private",
        },
      }),
      oxygen,
    );
    assert.ok(response);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), "*");
    assert.equal(response.headers.get("etag"), '"profile"');
    assert.equal(response.headers.get("set-cookie"), null);
    if (method === "HEAD") {
      assert.equal(await response.text(), "");
    } else {
      assert.deepEqual(await response.json(), profile);
    }
  }
  assert.equal(fetch.mock.callCount(), 2);
});

test("UCP discovery preserves upstream revalidation and rejects non-JSON failures", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    return new Response(null, { status: 304, headers: { etag: '"profile"' } });
  });
  const request = new Request(storefront + discovery);
  const unchanged = await handleUcpDiscovery(request, oxygen);
  assert.equal(unchanged?.status, 304);
  assert.equal(unchanged.headers.get("etag"), '"profile"');
  fetch.mock.mockImplementation(
    async () =>
      new Response("<html>Denied</html>", {
        status: 403,
        headers: { "content-type": "text/html" },
      }),
  );
  const denied = await handleUcpDiscovery(request, oxygen);
  assert.equal(denied?.status, 403);
  assert.equal(denied.headers.get("cache-control"), "no-store");
  assert.deepEqual(await denied.json(), {
    error: "Shopify UCP profile unavailable",
  });
});

test("the override applies only to configured GET and HEAD discovery requests", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch");
  const request = new Request(storefront + discovery);
  assert.equal(handleUcpDiscovery(request), null);
  assert.equal(
    handleUcpDiscovery(new Request(request, { method: "POST" }), oxygen),
    null,
  );
  for (const url of [
    "/",
    "/cart",
    "/wishlist",
    "/account/login",
    "/api/ucp/mcp",
  ]) {
    assert.equal(
      handleUcpDiscovery(new Request(storefront + url), oxygen),
      null,
    );
  }
  t.mock.method(console, "error", () => {});
  for (const invalidOrigin of [
    "http://shop-test.o2.myshopify.dev",
    "https://shop-test.o2.myshopify.dev.attacker.example",
    oxygen + "/password",
  ]) {
    const response = await handleUcpDiscovery(request, invalidOrigin);
    assert.equal(response?.status, 500);
  }
  assert.equal(fetch.mock.callCount(), 0);
});
