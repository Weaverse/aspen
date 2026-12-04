import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { build } from "esbuild";
const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: {
    resolveDir: root,
    loader: "tsx",
    contents: `
    import React from 'react';import {createRoot} from 'react-dom/client';
    import {ProductCardWishlistButton} from './app/components/wishlist/product-card-wishlist-button';
    import {ProductWishlistButton} from './app/components/wishlist/product-wishlist-button';
    import {ThemivoWishlistPage} from './app/components/wishlist/themivo-wishlist-page';
    import {useProductWishlist} from './app/components/wishlist/use-product-wishlist';
    const root=createRoot(document.getElementById('root'));
    function ProductWishlistFixture(){
      const {wishlistBelowCart,useAspenAppearance}=useProductWishlist();
      return <div className="flex flex-col" style={{width:256}}>
        {wishlistBelowCart && <ProductWishlistButton
          productId="gid://shopify/Product/123" productTitle="Chair"
          useAspenAppearance={useAspenAppearance}
        />}
      </div>;
    }
    window.renderProduct=({appearance,display,preset,fullWidth=false,saved=false,translations={}})=>{
      window.settings={pcardWishlistAppearance:appearance};window.saved=saved;
      window.data={themivoAppearance:{
        translations,productPlacement:"form",productEnabled:true,productDisplay:display,productFullWidth:fullWidth,
        buttonSize:"md",buttonRadius:12,buttonPreset:preset,accent:"#335577",
        customIcon:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>'
      }};
      root.render(<ProductWishlistFixture/>);
    };
    window.renderWishlist=(appearance,{empty=false,signedIn=true,viewingSaved=false,selectedLocale}={})=>{
      window.data={themivoAppearance:{translations:{},...appearance},selectedLocale};
      const list={id:"main",name:"My Wishlist",isDefault:true,role:"owner"};
      root.render(<ThemivoWishlistPage wishlist={{
        lists:[list], selected:list, signedIn, listCounts:{main:empty?0:1},
        items:empty?[]:[{productId:"product",variantId:"variant",title:"Chair"}],
        suggestions:[], savedCount:0, viewingSaved,
      }}/>);
    };
    window.renderCard=({appearance='aspen',saved=false,showOnMobile=false,showOnTablet=false}={})=>{
      window.settings={pcardWishlistAppearance:appearance};window.saved=saved;
      window.data={themivoAppearance:{customIcon:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',cardPosition:'top-right'}};
      root.render(<ProductCardWishlistButton productId="gid://shopify/Product/123" productTitle="Chair" showOnMobile={showOnMobile} showOnTablet={showOnTablet}/>);
    };`,
  },
  bundle: true,
  write: false,
  format: "iife",
  jsx: "automatic",
  define: { "import.meta.env.DEV": "false" },
  alias: { "~": `${root}app` },
  plugins: [
    {
      name: "wishlist-fixture",
      setup(builder) {
        const mocks = {
          "@weaverse/hydrogen/react-router":
            "export const useThemeSettings=()=>window.settings;export const useTranslation=()=>({t:key=>key});",
          "react-router":
            "export const useRouteLoaderData=()=>window.data;export const useFetcher=()=>({state:'idle'});export const useNavigate=()=>()=>{};",
          "./wishlist-provider":
            "export const useWishlist=()=>({isHidden:()=>false,isLoading:false,isUpdating:()=>false,isWishlisted:()=>window.saved,themivo:true,toggle:()=>{window.toggled=true;}});",
          "~/components/link":
            "export default function Link({to,children}){return <a href={to}>{children}</a>;}",
          "~/components/product/add-to-cart-button":
            "export const AddToCartButton=()=>null;",
          "~/hooks/use-prefix-path-with-locale":
            "export const usePrefixPathWithLocale=(path)=>path;",
          "./themivo-wishlist":
            "export const ListForm=()=>null;export const WishlistSuggestions=()=>null;",
          "./themivo-wishlist-page-item":
            "export const WishlistPageItem=({item})=><li>{item.title}</li>;export const DestinationMenu=()=>null;",
        };
        builder.onResolve({ filter: /.*/ }, ({ path }) =>
          path in mocks ? { path, namespace: "fixture" } : undefined,
        );
        builder.onLoad({ filter: /.*/, namespace: "fixture" }, ({ path }) => ({
          contents: mocks[path],
          loader: "jsx",
          resolveDir: root,
        }));
      },
    },
  ],
});
const sheet = await compile(
  await readFile(`${root}app/styles/app.css`, "utf8"),
  { base: `${root}app/styles`, onDependency: () => undefined },
);
const css = sheet.build(
  new Scanner({
    sources: [{ base: `${root}app`, pattern: "**/*.{ts,tsx}", negated: false }],
  }).scan(),
);

test("Below Add to Cart uses Aspen styling or the selected Themivo display", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(
      `<style>${css}:root{--color-background:white}</style><div id="root"></div>`,
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const button = page.locator("#root button");
    for (const width of [390, 834, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [display, preset] of [
        ["icon", "minimal"],
        ["text", "soft"],
        ["icon_text", "bold"],
      ]) {
        await page.evaluate((settings) => window.renderProduct(settings), {
          appearance: "themivo",
          display,
          preset,
        });
        await expect(button.locator("img")).toHaveCount(
          display === "text" ? 0 : 1,
        );
        await expect(button).toHaveText(
          display === "icon" ? "" : "wishlist.addShort",
        );
        await expect(button).toHaveCSS("height", "40px");
        await expect(button).toHaveCSS("border-radius", "12px");
        if (preset === "bold") {
          await expect(button).toHaveCSS(
            "background-color",
            "rgb(51, 85, 119)",
          );
        }
        if (display === "icon") {
          await expect(button).toHaveCSS("width", "40px");
        }
      }
      await page.evaluate(() =>
        window.renderProduct({
          appearance: "themivo",
          display: "icon_text",
          preset: "bold",
          fullWidth: true,
        }),
      );
      await expect(button).toHaveCSS("width", "256px");
      await button.click();
      expect(await page.evaluate(() => window.toggled)).toBe(true);
      await page.evaluate(() =>
        window.renderProduct({
          appearance: "aspen",
          display: "icon",
          preset: "bold",
          saved: true,
        }),
      );
      await expect(button).toHaveText("wishlist.inWishlist");
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(button.locator("img")).toHaveCount(0);
      await expect(button.locator("svg")).toHaveCount(1);
      await expect(button).toHaveCSS("width", "256px");
    }
  } finally {
    await browser.close();
  }
});

test("Long Themivo labels fit below Add to Cart and keep their accessible name", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 800 },
    });
    await page.setContent(
      `<style>${css}:root{--color-background:white}</style><div id="root"></div>`,
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const addLabel = "Ajouter ce produit à ma liste de favoris";
    const removeLabel = "Retirer ce produit de ma liste de favoris";
    for (const display of ["text", "icon_text"]) {
      for (const fullWidth of [false, true]) {
        for (const saved of [false, true]) {
          await page.evaluate((settings) => window.renderProduct(settings), {
            appearance: "themivo",
            display,
            preset: "bold",
            fullWidth,
            saved,
            translations: {
              "button.add": addLabel,
              "button.remove": removeLabel,
            },
          });
          const label = saved ? removeLabel : addLabel;
          const button = page.getByRole("button", {
            name: `${label}. Chair`,
            exact: true,
          });
          await expect(button).toHaveText(label);
          await expect(button).toHaveAttribute("aria-pressed", String(saved));
          const geometry = await button.evaluate((element) => ({
            width: element.getBoundingClientRect().width,
            container: element.parentElement.getBoundingClientRect().width,
            labelOverflow:
              element.querySelector("span").scrollWidth >
              element.querySelector("span").clientWidth,
          }));
          expect(geometry.width).toBeLessThanOrEqual(geometry.container);
          expect(geometry.labelOverflow).toBe(false);
          if (fullWidth) {
            expect(geometry.width).toBe(geometry.container);
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist sign-in sends shoppers to Shopify and preserves the market and active tab", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<div id="root"></div>');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() =>
      window.renderWishlist(
        { saveForLater: true },
        {
          empty: true,
          signedIn: false,
          viewingSaved: true,
          selectedLocale: { country: "FR", language: "FR" },
        },
      ),
    );
    for (const name of ["wishlist.newList", "wishlist.signIn"]) {
      const link = page.getByRole("link", { name, exact: true });
      await expect(link).toHaveAttribute(
        "href",
        "/account/login?return_to=%2Ffr-fr%2Fwishlist%3Fview%3Dsaved&locale=fr",
      );
    }
  } finally {
    await browser.close();
  }
});

test("Aspen card visibility is opt-in below desktop; Themivo cards and custom saved states remain usable", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(
      `<style>${css}</style><div id="root" class="relative size-64"></div>`,
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    for (const width of [390, 834, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => window.renderCard());
      const button = page.getByRole("button", {
        name: "wishlist.add",
        includeHidden: true,
      });
      await expect(button).toBeVisible({ visible: width >= 1033 });
      await page.evaluate(() => window.renderCard({ showOnTablet: true }));
      await expect(button).toBeVisible({ visible: width >= 768 });
      await page.evaluate(() => window.renderCard({ showOnMobile: true }));
      await expect(button).toBeVisible();
      await page.evaluate(() => window.renderCard({ appearance: "themivo" }));
      await expect(button).toBeVisible();
      await expect(button.locator("img")).toHaveCSS("opacity", "0.4");
      await button.click();
      expect(await page.evaluate(() => window.toggled)).toBe(true);
      await page.evaluate(() =>
        window.renderCard({ appearance: "themivo", saved: true }),
      );
      const saved = page.getByRole("button", { name: "wishlist.remove" });
      await expect(saved).toHaveAttribute("aria-pressed", "true");
      await expect(saved.locator("img")).toHaveCSS("opacity", "1");
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Page respects a locked layout and remembers shopper choices when switching is enabled", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    await page.route("https://wishlist.test/", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<div id='root'></div>",
      }),
    );
    await page.goto("https://wishlist.test/");
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() => {
      localStorage.setItem("aspen:themivo-wishlist-layout", "grid");
      window.renderWishlist({
        wishlistLayout: "list",
        allowLayoutSwitch: false,
      });
    });
    const list = page.getByRole("list").filter({ hasText: "Chair" });
    const gridToggle = page.getByRole("button", { name: "wishlist.grid" });
    const listToggle = page.getByRole("button", { name: "wishlist.list" });
    await expect(list).toHaveClass(/lg:grid-cols-2/);
    await expect(gridToggle).toHaveCount(0);
    await expect(listToggle).toHaveCount(0);
    for (const width of [1440, 430]) {
      await page.setViewportSize({ width, height: 900 });
      const snapshot = await page.locator("#root").ariaSnapshot();
      expect(snapshot.match(/\(wishlist\.itemCountOne\)/g)).toHaveLength(1);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() =>
      window.renderWishlist({
        wishlistLayout: "list",
        allowLayoutSwitch: true,
      }),
    );
    for (const width of [1440, 834, 430]) {
      await page.setViewportSize({ width, height: 900 });
      await gridToggle.click();
      await expect(gridToggle).toHaveAttribute("aria-pressed", "true");
      await listToggle.click();
      await expect(listToggle).toHaveAttribute("aria-pressed", "true");
    }
    expect(
      await page.evaluate(() =>
        localStorage.getItem("aspen:themivo-wishlist-layout"),
      ),
    ).toBe("list");
  } finally {
    await browser.close();
  }
});

test("Wishlist Page uses a configured empty-state image and falls back when it fails", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const imageUrl = "https://wishlist.test/empty.svg";
    const missingUrl = "https://wishlist.test/missing.svg";
    await page.route(
      (url) => url.pathname === "/empty.svg",
      (route) =>
        route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>',
        }),
    );
    await page.route(
      (url) => url.pathname === "/missing.svg",
      (route) => route.fulfill({ status: 404 }),
    );
    await page.setContent("<div id='root'></div>");
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(
      (src) =>
        window.renderWishlist(
          { emptyShowIcon: true, emptyImageUrl: src },
          { empty: true },
        ),
      imageUrl,
    );
    const empty = page
      .getByRole("heading", { name: "wishlist.emptyTitle" })
      .locator("..");
    const image = empty.locator("img");
    await expect(image).toHaveAttribute("src", /\/empty\.svg\?/);
    await expect
      .poll(() => image.evaluate((node) => node.naturalWidth))
      .toBe(10);
    await expect(empty.locator("svg")).toHaveCount(0);
    await page.evaluate(
      (src) =>
        window.renderWishlist(
          { emptyShowIcon: true, emptyImageUrl: src },
          { empty: true },
        ),
      missingUrl,
    );
    await expect(empty.locator("svg")).toBeVisible();
    await expect(empty.locator("img")).toHaveCount(0);
    await page.evaluate(
      (src) =>
        window.renderWishlist(
          { emptyShowIcon: false, emptyImageUrl: src },
          { empty: true },
        ),
      imageUrl,
    );
    await expect(empty.locator("img,svg")).toHaveCount(0);
  } finally {
    await browser.close();
  }
});
