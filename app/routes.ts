import {
  index,
  prefix,
  type RouteConfig,
  route,
} from "@react-router/dev/routes";

export default [
  route("robots.txt", "routes/[robots.txt].tsx"),
  route("agents.md", "routes/seo/llms.ts", { id: "agents-md" }),
  route("llms.txt", "routes/seo/llms.ts"),
  ...prefix(":locale?", [
    index("routes/($locale)._index.tsx"),
    route("wishlist", "routes/($locale).wishlist.tsx"),
    route("wishlist/preview", "routes/($locale).wishlist.preview.tsx"),
    route(
      "wishlist/shared/:token",
      "routes/($locale).wishlist.shared.$token.tsx",
    ),
    route("wishlist/join/:token", "routes/($locale).wishlist.join.$token.tsx"),
    route("search", "routes/($locale).search.tsx"),
    route(
      ":shopid/orders/:token/authenticate",
      "routes/($locale).$shopid.orders.$token.authenticate.tsx",
    ),
    route("sitemap.xml", "routes/($locale).[sitemap.xml].tsx"),
    route(
      "sitemap/:type/:page.xml",
      "routes/($locale).sitemap.$type.$page[.xml].tsx",
    ),
    route("pages/:pageHandle", "routes/($locale).pages.$pageHandle.tsx"),
    route("contact", "routes/($locale).contact.tsx"),
    route("discount/:code", "routes/($locale).discount.$code.tsx"),
    ...prefix("api", [
      route(
        ":version/graphql.json",
        "routes/($locale).api.$version.[graphql.json].tsx",
      ),
      route("contact", "routes/($locale).api.contact.ts"),
      route(
        "collection/:collectionHandle/product-count",
        "routes/($locale).api.collection.$collectionHandle.product-count.ts",
      ),
      route("countries", "routes/($locale).api.countries.ts"),
      route("combined-prices", "routes/($locale).api.combined-prices.ts"),
      route(
        "cart-inventory-policy",
        "routes/($locale).api.cart-inventory-policy.ts",
      ),
      route("featured-items", "routes/($locale).api.featured-items.ts"),
      route("klaviyo", "routes/($locale).api.klaviyo.ts"),
      route("back-in-stock", "routes/($locale).api.back-in-stock.ts"),
      route("predictive-search", "routes/($locale).api.predictive-search.ts"),
      route("product", "routes/($locale).api.product.ts"),
      route("products", "routes/($locale).api.products.ts"),
      route("wishlist", "routes/($locale).api.wishlist.ts"),
      route(
        "wishlist/saved-cart",
        "routes/($locale).api.wishlist.saved-cart.ts",
      ),
      route(
        "review/:productHandle",
        "routes/($locale).api.review.$productHandle.ts",
      ),
    ]),
    route("blog/:blogHandle", "routes/($locale).blog.$blogHandle.tsx"),
    ...prefix("blogs", [
      index("routes/($locale).blogs._index.tsx"),
      route(":articleHandle", "routes/($locale).blogs.$articleHandle.tsx"),
      route(
        ":blogHandle/:articleHandle",
        "routes/($locale).blogs.$blogHandle.$articleHandle.tsx",
      ),
    ]),
    ...prefix("policies", [
      index("routes/($locale).policies._index.tsx"),
      route(":policyHandle", "routes/($locale).policies.$policyHandle.tsx"),
    ]),
    ...prefix("cart", [
      index("routes/($locale).cart.tsx"),
      route("add/:variantId", "routes/($locale).cart.add.$variantId.ts"),
      route(":lines", "routes/($locale).cart.$lines.tsx"),
    ]),
    ...prefix("collections", [
      index("routes/($locale).collections._index.tsx"),
      route(
        ":collectionHandle",
        "routes/($locale).collections.$collectionHandle.tsx",
      ),
    ]),
    ...prefix("products", [
      index("routes/($locale).products._index.tsx"),
      route(":productHandle", "routes/($locale).products.$productHandle.tsx"),
    ]),
    route("account/authorize", "routes/($locale).account_.authorize.ts"),
    route("account/login", "routes/($locale).account_.login.tsx"),
    route("account/logout", "routes/($locale).account_.logout.ts"),
    route("account", "routes/($locale).account.tsx", [
      route("profile", "routes/($locale).account.profile.tsx"),
      route("edit", "routes/($locale).account.edit.tsx"),
      route("addresses", "routes/($locale).account.addresses.tsx"),
      route("address/:id", "routes/($locale).account.address.$id.tsx"),
      ...prefix("orders", [
        index("routes/($locale).account.orders._index.tsx"),
        route(":id", "routes/($locale).account.orders.$id.tsx"),
      ]),
      route("*", "routes/($locale).account.$.tsx"),
    ]),
    route("*", "routes/($locale).$.tsx"),
  ]),
] satisfies RouteConfig;
