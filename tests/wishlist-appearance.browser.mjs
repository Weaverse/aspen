import assert from "node:assert/strict";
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
    import {CartDrawer} from './app/components/layout/cart-drawer';
    import {ThemivoWishlistDialog} from './app/components/wishlist/themivo-wishlist-dialog';
    import {ThemivoWishlistPage} from './app/components/wishlist/themivo-wishlist-page';
    import {ThemivoWishlistItems} from './app/components/wishlist/themivo-wishlist-items';
    import {ThemivoWishlistPageLayout} from './app/components/wishlist/themivo-wishlist-page-layout';
    import {useProductWishlist} from './app/components/wishlist/use-product-wishlist';
    import {useCartStore} from './app/components/cart/store';
    import {SaveCartLineForLater} from './app/components/cart/cart-saved-for-later';
    import {localizeWishlist} from './app/locales/wishlist';
    const root=createRoot(document.getElementById('root'));
    window.setCartAtLimit=(atLimit, ids=["variant0"])=>useCartStore.setState({
      serverCart:atLimit ? {id:"cart",lines:{nodes:ids.map(id=>({
        id:id==="variant0"?"line":id,quantity:1,merchandise:{id,quantityAvailable:1}
      }))}} : null,
    });
    window.stageWishlistAdd=(merchandiseId)=>useCartStore.getState().stagePendingAdd([{merchandiseId,quantity:1}]);
    window.clearWishlistAdd=(token)=>useCartStore.getState().clearPendingAdd(token);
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
    window.renderWishlist=(appearance,{name="My Wishlist",empty=false,signedIn=true,viewingSaved=false,selectedLocale,items,shared=false,custom=false,suggestions=[],wishlistAppearance,extraLists=[]}={})=>{
      if (wishlistAppearance) window.settings={pcardWishlistAppearance:wishlistAppearance};
      window.data={themivoAppearance:{translations:{},...appearance},selectedLocale};
      const list={id:"main",name,isDefault:!custom,role:"owner",shared};
      window.markWishlistShared=()=>window.renderWishlist(appearance,{empty,signedIn,viewingSaved,selectedLocale,items,shared:true,suggestions,wishlistAppearance});
      root.render(<ThemivoWishlistPage wishlist={{
        lists:[list,...extraLists], selected:viewingSaved?undefined:list, signedIn, listCounts:{main:empty?0:1},
        items:items??(empty?[]:[{productId:"product",variantId:"variant",merchandiseId:"variant",quantity:1,title:"Chair",handle:"chair",swatches:[]}]),
        suggestions, savedCount:viewingSaved?(items?.length??0):0, viewingSaved,
      }}/>);
    };
    window.renderSharedWishlist=(appearance,{variantPair=false,empty=false}={})=>{
      window.data={themivoAppearance:{translations:{},...appearance}};
      const items=[{productId:"product",variantId:"variant",merchandiseId:"variant",quantity:1,title:"Chair",handle:"chair",swatches:[],selectedOptions:[{name:"Size",value:"Large"}]}];
      if(variantPair) items.push({...items[0],variantId:"variant-small",merchandiseId:"variant-small",selectedOptions:[{name:"Size",value:"Small"}]});
      root.render(<ThemivoWishlistPageLayout title="Shared favorites">
        <ThemivoWishlistItems items={empty?[]:items}/>
      </ThemivoWishlistPageLayout>);
    };
    window.renderCartSave=({appearance,enabled=true})=>{
      window.settings={pcardWishlistAppearance:appearance};
      window.data={themivoAppearance:{saveForLater:enabled,translations:{"sfl.button":"Set aside"}}};
      root.render(<SaveCartLineForLater line={{id:"cart-line",quantity:1,attributes:[],merchandise:{product:{id:"product"}}}}/>);
    };
    window.renderOverlay=(mode,{empty=false,nextCursor,saved=false,name="My Wishlist",shared=false,appearance,withCart=false,custom=false,language,merchantOverrides,extraLists=[]}={})=>{
      window.data={
        themivoAppearance:{translations:{},allowLayoutSwitch:true,saveForLater:true,...appearance},
        weaverseTheme:{ staticContent:localizeWishlist(undefined,language), merchantOverrides },
      };
      const list={id:"main",name,isDefault:!custom,role:"owner",shared};
      window.overlayWishlist={
        lists:[list,...extraLists],selected:list,signedIn:true,listCounts:{main:empty?0:18},savedCount:0,nextCursor,
        items:Array.from({length:empty?0:18},(_,i)=>({
          productId:"product"+i,variantId:"variant"+i,title:"Chair "+(i+1),
          merchandiseId:"variant"+i,quantity:1,handle:"chair-"+(i+1),swatches:[]
        })),
        suggestions:[],viewingSaved:false,
      };
      window.savedItems=saved ? window.overlayWishlist.items.slice(0,2) : [];
      root.render(<>
        {withCart && <CartDrawer/>}
        <ThemivoWishlistDialog mode={mode} label="Open wishlist" triggerClassName="">
          Open wishlist
        </ThemivoWishlistDialog>
      </>);
    };
    window.renderCard=({appearance='aspen',saved=false,enabled=true,cardEnabled=true}={})=>{
      window.settings={pcardWishlistAppearance:appearance,pcardEnableWishlist:enabled};window.saved=saved;
      window.data={themivoAppearance:{cardEnabled,customIcon:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',cardPosition:'top-right'}};
      root.render(<ProductCardWishlistButton productId="gid://shopify/Product/123" productTitle="Chair"/>);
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
          "@weaverse/hydrogen/react-router": `import en from "~/locales/en-us.json";
            const labels = {
              "wishlist.moveShort": en.wishlist.moveShort,
              "wishlist.saveForLater": en.wishlist.saveForLater,
              "wishlist.emptyDescription": en.wishlist.emptyDescription,
              "wishlist.continueShopping": en.wishlist.continueShopping,
              "wishlist.addToBag": en.wishlist.addToBag,
              "wishlist.addAllToBag": en.wishlist.addAllToBag,
              "wishlist.visitWishlist": en.wishlist.visitWishlist,
              "wishlist.visitWishlistDrawer": en.wishlist.visitWishlistDrawer,
              "wishlist.selectLoadedItems": en.wishlist.selectLoadedItems,
              "wishlist.logIn": en.wishlist.logIn,
              "product.soldOut": en.product.soldOut,
              "product.unavailable": en.product.unavailable,
              "wishlist.share": en.wishlist.share,
              "wishlist.shareTitle": en.wishlist.shareTitle,
              "wishlist.createShareLink": en.wishlist.createShareLink,
              "wishlist.showShare": en.wishlist.showShare,
              "wishlist.shareLink": en.wishlist.shareLink,
              "wishlist.shareLinkReady": en.wishlist.shareLinkReady,
              "wishlist.shareTryAgain": en.wishlist.shareTryAgain,
              "wishlist.shareEmail": en.wishlist.shareEmail,
            };
            export const useThemeSettings=()=>window.settings;
            const lookup=(source,key)=>key.split(".").reduce((value,part)=>value?.[part],source);
            export const useTranslation=()=>({t:key=>
              lookup(window.data?.weaverseTheme?.merchantOverrides,key) ??
              lookup(window.data?.weaverseTheme?.staticContent,key) ??
              labels[key]??key
            });`,
          "react-router": `import React,{useCallback,useEffect,useState} from "react";
            export const useRouteLoaderData=()=>window.data;
            export const useFetchers=()=>[];
            export const useNavigate=()=>()=>{};
            export const useLocation=()=>({pathname:"/",search:""});
            function Form({onSubmit,method,...props}){
              return <form {...props} onSubmit={event=>{
                event.preventDefault();
                const form=new FormData(event.currentTarget);
                if (form.get("intent") === "share") {
                  const fields=[...form];
                  window.shareRequests=[...(window.shareRequests??[]), fields];
                  if (window.shareShouldFail) {
                    onSubmit({error:"wishlist.errors.requestFailed"});
                    return;
                  }
                  window.markWishlistShared?.();
                  onSubmit({listId:form.get("listId"),shareToken:"share-test"});
                  return;
                }
                window.savedTransfer={action:props.action,method,fields:[...form]};
                onSubmit({cart:{id:"test-cart"}},form.get("intent"));
              }}/>;
            }
            export function useFetcher(){
              const [data,setData]=useState();
              const [state,setState]=useState("idle");
              const [savedView,showSavedView]=useState(false);
              useEffect(()=>{
                if(!savedView || !window.revalidateSavedRows) return;
                const removeRestoredRows=()=>setData(previous=>({...previous,items:[],savedCount:0}));
                window.addEventListener("restore-revalidation",removeRestoredRows);
                return ()=>window.removeEventListener("restore-revalidation",removeRestoredRows);
              },[savedView]);
              const resolveForm=useCallback((result,intent)=>{
                setData(result);
                if(intent !== "restore" || !window.revalidateSavedRows) return;
                setState("loading");
                setTimeout(()=>{
                  window.dispatchEvent(new Event("restore-revalidation"));
                  setState("idle");
                },50);
              },[]);
              const load=useCallback((to)=>{
                if(window.holdWishlistLoad){
                  setState("loading");
                  window.resolveWishlistLoad=()=>{
                    setData(window.overlayWishlist);
                    setState("idle");
                  };
                  return;
                }
                const wishlist=window.overlayWishlist;
                if(to.includes("cursor=") && window.overlayNextPage) {
                  setData(window.overlayNextPage);
                  return;
                }
                const viewingSaved=to.includes("view=saved");
                showSavedView(viewingSaved);
                if(wishlist) setData(viewingSaved
                  ? {...wishlist,viewingSaved:true,selected:undefined,items:window.savedItems,savedCount:window.savedItems.length}
                  : wishlist);
              },[]);
              return {state,data,load,submit:(form,options)=>{
                window.wishlistMutation={fields:[...form],...options};
              },Form:useCallback(props=><Form {...props} onSubmit={resolveForm}/>,[resolveForm])};
            }`,
          "./wishlist-provider":
            "export const useWishlist=()=>({isHidden:()=>false,isLoading:false,isUpdating:()=>false,isWishlisted:()=>window.saved,themivo:true,toggle:()=>{window.toggled=true;}});",
          "~/components/link":
            "export function Link({to,children,...props}){return <a href={to} {...props}>{children}</a>;} export default Link;",
          "~/components/product/add-to-cart-button": `import {Button} from "~/components/button";
            import {cn} from "~/utils/cn";
            export function AddToCartButton({children,disabled,lines,onAdded,className,containerClassName,variant="primary"}){
              return <div className={containerClassName}><Button variant={variant} disabled={disabled || !lines.length}
                className={cn(className,variant!=="outline" && "!border-none","px-6 py-5")}
                onClick={event=>{
                  window.addedLines=lines;
                  if(window.blurBeforeCartOpen) event.currentTarget.blur();
                  onAdded?.();
                }}>{children}</Button></div>;
            }`,
          "./cart-sync": "export const useCartFetcherSync=()=>{};",
          "~/components/product/product-card":
            "export const ProductCard=({product,aspenWishlistAppearance,flushHorizontalPadding})=><article data-aspen-wishlist={aspenWishlistAppearance} data-flush-horizontal-padding={flushHorizontalPadding}>{product.title}</article>;",
          "~/components/cart/cart": "export const Cart=()=>null;",
          "~/components/product/variant-prices":
            "export const VariantPrices=({variant,className,compareAtPriceClassName})=><div className={className}><span>{variant.price.amount}</span>{variant.compareAtPrice && <span className={compareAtPriceClassName}>{variant.compareAtPrice.amount}</span>}</div>;",
          "~/hooks/use-prefix-path-with-locale":
            "export const usePrefixPathWithLocale=(path)=>path;",
        };
        builder.onResolve(
          { filter: /^~\/components\/wishlist\/wishlist-provider$/ },
          () => ({
            path: "./wishlist-provider",
            namespace: "fixture",
          }),
        );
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
      `<style>${css}:root{--color-background:white;--page-padding:32px;--body-base-size:14px}</style><div id="root"></div>`,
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
        } else {
          expect((await button.boundingBox()).width).toBeLessThan(256);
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
          fullWidth: false,
          translations: { "button.add": "Save to my list" },
        }),
      );
      await expect(button).toHaveText("wishlist.inWishlist");
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(button.locator("img")).toHaveCount(0);
      await expect(button.locator("svg")).toHaveCount(1);
      await expect(button).toHaveCSS("width", "256px");
      await page.evaluate(() =>
        window.renderProduct({
          appearance: "aspen",
          display: "icon_text",
          preset: "bold",
          fullWidth: true,
          translations: { "button.add": "Save to my list" },
        }),
      );
      await expect(button).toHaveText("wishlist.addShort");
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
      `<style>${css}:root{--color-background:white;--page-padding:32px;--body-base-size:14px}</style><div id="root"></div>`,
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
    await page.setContent(
      `<style>${css}:root{--body-base-size:14px}</style><div id="root"></div>`,
    );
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
    for (const name of ["wishlist.newList", "Log in"]) {
      const link = page.getByRole("link", { name, exact: true });
      await expect(link).toHaveAttribute(
        "href",
        "/account/login?return_to=%2Ffr-fr%2Fwishlist%3Fview%3Dsaved&locale=fr",
      );
    }
    const login = page.getByRole("link", { name: "Log in", exact: true });
    await expect(login).toHaveCSS("font-weight", "600");
    await expect(login).toHaveCSS("line-height", "22.4px");
    await expect(login).toHaveCSS("text-decoration-line", "underline");
  } finally {
    await browser.close();
  }
});

test("Wishlist unavailable cards show the bag icon, muted details and disabled styling", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    await page.setContent(
      `<style>${css}:root{--body-base-size:14px;--color-text-light:#979797;--btn-secondary-bg:#f0efed}</style><div id="root"></div>`,
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() =>
      window.renderWishlist(
        {},
        {
          items: [
            {
              productId: "product",
              variantId: "variant",
              merchandiseId: null,
              quantity: 1,
              title: "Chair",
              handle: "chair",
              swatches: [],
            },
          ],
        },
      ),
    );
    const soldOut = page.getByRole("button", {
      name: "Unavailable",
      exact: true,
    });
    await expect(soldOut).toBeDisabled();
    await expect(soldOut).toHaveCSS("color", "rgb(151, 151, 151)");
    await expect(soldOut).toHaveCSS("opacity", "1");
    await expect(soldOut.locator('svg[aria-hidden="true"]')).toHaveCSS(
      "width",
      "14px",
    );
  } finally {
    await browser.close();
  }
});

test("Product card Wishlist stays visible on every device and respects merchant settings", async () => {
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
      await expect(button).toBeVisible();
      await button.click();
      expect(await page.evaluate(() => window.toggled)).toBe(true);
      await page.evaluate(() => window.renderCard({ enabled: false }));
      await expect(button).toHaveCount(0);
      await page.evaluate(() =>
        window.renderCard({ appearance: "themivo", cardEnabled: false }),
      );
      await expect(button).toHaveCount(0);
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
    const listToggle = page.getByRole("button", {
      name: "wishlist.list",
      exact: true,
    });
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

test("Wishlist Share uses the Figma controls and preserves link sharing across surfaces", async () => {
  const browser = await chromium.launch();
  try {
    for (const [mode, width] of [
      ["page", 1440],
      ["popup", 834],
      ["drawer", 390],
    ]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const facebookUrl =
        "https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fwishlist.test%2Fwishlist%2Fshared%2Fshare-test";
      await page.context().route(facebookUrl, (route) =>
        route.fulfill({
          contentType: "text/plain",
          body: "Share destination",
        }),
      );
      await page.route("https://wishlist.test/", (route) =>
        route.fulfill({
          contentType: "text/html",
          body: `<style>${css}:root{--body-base-size:14px;--color-background:white;--color-text:#343231;--radius-md:12px;--z-storefront-dialog:45;--z-storefront-dialog-priority:50}</style><div id="root"></div>`,
        }),
      );
      await page.goto("https://wishlist.test/");
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate((view) => {
        window.shareTab = {
          opener: window,
          closed: false,
          close() {
            this.closed = true;
          },
          location: {
            replace(url) {
              window.openedShare = url;
            },
          },
        };
        if (view !== "page") {
          window.open = () => (view === "popup" ? null : window.shareTab);
        }
        const appearance = { shareChannels: ["facebook", "x"] };
        if (view === "page") {
          window.renderWishlist(appearance);
        } else {
          window.renderOverlay(view, { shared: true, appearance });
        }
      }, mode);
      if (mode !== "page") {
        await page.getByRole("button", { name: "Open wishlist" }).click();
      }
      const trigger = page.getByRole("button", {
        name: "Create share link",
        exact: true,
      });
      await trigger.click();
      const share = page.getByRole("dialog", { name: "Share", exact: true });
      await expect(share).toHaveCSS("animation-name", "fade-in");
      await expect(share).toHaveCSS("padding-bottom", "40px");
      const facebook = share.getByRole("button", {
        name: "Facebook",
        exact: true,
      });
      await expect(facebook.locator("..")).toHaveCSS("height", "60px");
      await expect(facebook).toHaveCSS("width", "28px");
      await expect(facebook.locator("svg")).toHaveCSS("width", "18px");
      await expect(facebook).toBeEnabled();
      await expect(
        share.getByRole("button", { name: "Pinterest" }),
      ).toHaveCount(0);
      assert.equal(await page.evaluate(() => window.shareRequests), undefined);
      if (mode === "drawer") {
        await page.evaluate(() => {
          window.shareShouldFail = true;
        });
        await facebook.click();
        await expect(share.getByRole("alert")).toBeVisible();
        await expect
          .poll(() => page.evaluate(() => window.shareTab.closed))
          .toBe(true);
        await page.evaluate(() => {
          window.shareShouldFail = false;
          window.shareTab.closed = false;
          window.shareRequests = [];
        });
      }
      const reopenedTab =
        mode === "page" ? page.waitForEvent("popup", { timeout: 5000 }) : null;
      await facebook.click();
      assert.deepEqual(await page.evaluate(() => window.shareRequests), [
        [
          ["intent", "share"],
          ["listId", "main"],
        ],
      ]);
      const publicLink = share.getByRole("link", { name: "Open share link" });
      await expect(publicLink).toHaveAttribute(
        "href",
        "/wishlist/shared/share-test",
      );
      await expect(publicLink).toHaveAttribute("target", "_blank");
      await expect(
        share.getByRole("link", { name: "Facebook", exact: true }),
      ).toHaveAttribute("href", facebookUrl);
      if (reopenedTab) {
        const tab = await reopenedTab;
        await tab.waitForURL(facebookUrl);
        assert.equal(await tab.evaluate(() => window.opener), null);
        await tab.close();
      } else if (mode === "popup") {
        await expect(
          share.getByText(
            "Share link is ready. Select a sharing option again to open it.",
          ),
        ).toBeVisible();
      } else {
        await expect
          .poll(() => page.evaluate(() => window.openedShare))
          .toBe(facebookUrl);
        assert.equal(await page.evaluate(() => window.shareTab.opener), null);
      }
      await expect(
        share.getByRole("button", { name: "wishlist.invite" }),
      ).toBeVisible();
      await expect(
        share.getByRole("button", { name: "wishlist.revoke" }),
      ).toBeVisible();
      await share.evaluate((dialog) => {
        dialog.addEventListener("animationend", (event) => {
          if (event.animationName === "fade-out") {
            document.body.dataset.shareExitAnimation = event.animationName;
          }
        });
      });
      if (mode === "page") {
        await page.keyboard.press("Escape");
      } else if (mode === "popup") {
        await share
          .getByRole("button", { name: "accessibility.close" })
          .click();
      } else {
        await page.mouse.click(2, 2);
      }
      await expect(page.locator("body")).toHaveAttribute(
        "data-share-exit-animation",
        "fade-out",
      );
      await expect(share).toBeHidden();
      await expect(trigger).toBeFocused();
      if (mode === "page") {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await trigger.click();
        await expect(share).toHaveCSS("animation-name", "none");
        await page.keyboard.press("Escape");
        await expect(share).toBeHidden();
        await expect(trigger).toBeFocused();
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist list dialogs use the same fade as Share", async () => {
  const browser = await chromium.launch();
  try {
    for (const [presentation, width] of [
      ["page", 1440],
      ["popup", 834],
      ["drawer", 390],
    ]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate((mode) => {
        if (mode === "page") {
          window.renderWishlist({}, { custom: true });
        } else {
          window.renderOverlay(mode, { custom: true });
        }
      }, presentation);
      if (presentation !== "page") {
        await page.getByRole("button", { name: "Open wishlist" }).click();
      }
      for (const [triggerLabel, dialogLabel] of [
        ["wishlist.newList", "wishlist.newList"],
        ["wishlist.rename", "wishlist.renameTitle"],
        ["wishlist.delete", "wishlist.deleteTitle"],
      ]) {
        const trigger = page.getByRole("button", {
          name: triggerLabel,
          exact: true,
        });
        await trigger.click();
        const dialog = page.getByRole("dialog", {
          name: dialogLabel,
          exact: true,
        });
        await expect(dialog).toHaveCSS("animation-name", "fade-in");
        await expect(dialog).toHaveCSS("animation-duration", "0.2s");
        await dialog.evaluate((panel) => {
          delete document.body.dataset.listDialogExit;
          panel.addEventListener("animationend", (event) => {
            if (event.animationName === "fade-out") {
              document.body.dataset.listDialogExit = event.animationName;
            }
          });
        });
        if (triggerLabel === "wishlist.rename") {
          await dialog
            .getByRole("button", { name: "wishlist.saveList" })
            .click();
        } else {
          await dialog.getByRole("button", { name: "actions.cancel" }).click();
        }
        await expect(page.locator("body")).toHaveAttribute(
          "data-list-dialog-exit",
          "fade-out",
        );
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Shared Wishlist uses the Aspen cards and Grid/List control without list mutations", async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 834, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate(() =>
        window.renderSharedWishlist({
          allowLayoutSwitch: true,
          wishlistLayout: "grid",
        }),
      );
      const shared = page.getByRole("region", { name: "Shared favorites" });
      await expect(shared.locator("[data-wishlist-layout]")).toHaveAttribute(
        "data-wishlist-layout",
        "grid",
      );
      const variantText = shared.getByText("Large", { exact: true });
      const variantLinks = shared.locator(
        'a[href="/products/chair?Size=Large"]',
      );
      await expect(variantText).toHaveCount(0);
      await expect(variantLinks).toHaveCount(2);
      await expect(
        shared.getByRole("button", { name: "wishlist.listOptions" }),
      ).toHaveCount(0);
      await shared
        .getByRole("button", { name: "wishlist.list", exact: true })
        .click();
      await expect(shared.locator("[data-wishlist-layout]")).toHaveAttribute(
        "data-wishlist-layout",
        "list",
      );
      await expect(variantText).toHaveCount(0);
      await expect(variantLinks).toHaveCount(2);
      await shared.getByRole("button", { name: "Add to bag" }).click();
      assert.deepEqual(await page.evaluate(() => window.addedLines), [
        { merchandiseId: "variant", quantity: 1 },
      ]);
      await page.evaluate(() => {
        window.settings = { pcardWishlistAppearance: "themivo" };
        window.renderSharedWishlist(
          {
            allowLayoutSwitch: true,
            translations: { "list.add_to_cart": "Ajouter au panier" },
          },
          { variantPair: true },
        );
      });
      await expect(variantText).toBeVisible();
      await expect(shared.getByText("Small", { exact: true })).toBeVisible();
      await expect(
        shared.getByRole("button", { name: "Ajouter au panier", exact: true }),
      ).toHaveCount(2);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Page and Shared Wishlist keep their responsive spacing when empty or populated", async () => {
  const browser = await chromium.launch();
  try {
    for (const { width, sidePadding, topPadding } of [
      { width: 430, sidePadding: 16, topPadding: 40 },
      { width: 834, sidePadding: 32, topPadding: 40 },
      { width: 1032, sidePadding: 32, topPadding: 40 },
      { width: 1033, sidePadding: 40, topPadding: 80 },
      { width: 1728, sidePadding: 40, topPadding: 80 },
    ]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      for (const view of ["wishlist", "saved", "shared"]) {
        const container = page
          .getByRole("region", {
            name: view === "shared" ? "Shared favorites" : "wishlist.title",
          })
          .locator(":scope > div")
          .first();
        for (const empty of [true, false]) {
          await page.evaluate(
            ({ surface, isEmpty }) => {
              if (surface === "shared") {
                window.renderSharedWishlist({}, { empty: isEmpty });
              } else {
                window.renderWishlist(
                  { saveForLater: true },
                  { empty: isEmpty, viewingSaved: surface === "saved" },
                );
              }
            },
            { surface: view, isEmpty: empty },
          );
          await expect(container.locator("li")).toHaveCount(empty ? 0 : 1);
          await expect(container).toHaveCSS(
            "padding",
            `${view === "shared" ? 80 : topPadding}px ${sidePadding}px 120px`,
          );
          await expect(container).toHaveCSS("max-width", "1280px");
          if (view !== "shared") {
            const description = await container
              .locator("header > p")
              .boundingBox();
            const tabs = await container
              .getByRole("navigation", { name: "wishlist.lists" })
              .boundingBox();
            assert.ok(description && tabs);
            expect(tabs.y - (description.y + description.height)).toBeCloseTo(
              48,
            );
          }
          const heading = await container
            .getByRole("heading", { level: 1 })
            .boundingBox();
          assert.ok(heading);
          const gutter = (width - Math.min(width, 1280)) / 2 + sidePadding;
          expect(heading.x).toBe(gutter);
          expect(width - heading.x - heading.width).toBe(gutter);
        }
      }
      await page.close();
    }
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
    await page.evaluate((src) => {
      window.settings = { pcardWishlistAppearance: "themivo" };
      window.renderWishlist(
        { emptyShowIcon: true, emptyImageUrl: src },
        { empty: true },
      );
    }, imageUrl);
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

test("Wishlist empty copy, artwork and CTA follow Appearance across all surfaces", async () => {
  const browser = await chromium.launch();
  try {
    for (const surface of ["page", "popup", "drawer", "shared"]) {
      const page = await browser.newPage({
        viewport: { width: 834, height: 900 },
      });
      await page.route("https://wishlist.test/**", (route) =>
        route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>',
        }),
      );
      await page.setContent(
        `<style>${css}:root{--page-padding:32px}</style><div id="root"></div>`,
      );
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      const render = (design) =>
        page.evaluate(
          ({ surface, design }) => {
            window.settings = { pcardWishlistAppearance: design };
            const appearance = {
              translations: {
                "list.empty_body": "Save your favorite finds here.",
                "list.continue_shopping": "Explore the collection",
              },
              emptyShowIcon: true,
              emptyImageUrl: "https://wishlist.test/empty.svg",
              emptyShowButton: true,
              emptyButtonPath: "/collections/favorites",
            };
            if (surface === "page")
              window.renderWishlist(appearance, { empty: true });
            else if (surface === "shared")
              window.renderSharedWishlist(appearance, { empty: true });
            else window.renderOverlay(surface, { appearance, empty: true });
          },
          { surface, design },
        );
      await render("aspen");
      if (surface === "popup" || surface === "drawer") {
        await page.getByRole("button", { name: "Open wishlist" }).click();
      }
      await expect(
        page.getByRole("link", { name: "Continue shopping" }),
      ).toHaveAttribute("href", "/collections/all");
      await expect(
        page.getByText("Save your favorite finds here."),
      ).toHaveCount(0);
      await expect(page.locator('img[src*="empty.svg"]')).toHaveCount(0);
      await render("themivo");
      await expect(
        page.getByRole("link", { name: "Explore the collection" }),
      ).toHaveAttribute("href", "/collections/favorites");
      await expect(
        page.getByText("Save your favorite finds here."),
      ).toBeVisible();
      await expect(page.locator('img[src*="empty.svg"]')).toBeVisible();
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Cart Save for later uses the selected Appearance and keeps the same transfer action", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<div id="root"></div>');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    for (const [appearance, label] of [
      ["aspen", "Save for later"],
      ["themivo", "Set aside"],
    ]) {
      await page.evaluate(
        (appearance) => window.renderCartSave({ appearance }),
        appearance,
      );
      await page.getByRole("button", { name: label, exact: true }).click();
      assert.deepEqual(await page.evaluate(() => window.savedTransfer), {
        action: "/api/wishlist/saved-cart",
        method: "post",
        fields: [
          ["intent", "save"],
          ["lineId", "cart-line"],
        ],
      });
    }
    await page.evaluate(() =>
      window.renderCartSave({ appearance: "aspen", enabled: false }),
    );
    await expect(page.getByRole("button")).toHaveCount(0);
  } finally {
    await browser.close();
  }
});

test("Closing Cart Drawer from the keyboard returns focus to its navbar trigger", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    await page.setContent(
      `<style>${css}:root{--page-padding:40px}</style><div id="root"></div>`,
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() =>
      window.renderOverlay("popup", { withCart: true }),
    );
    const trigger = page.getByRole("button", {
      name: "accessibility.openCart",
    });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const drawer = page.getByRole("dialog", { name: "cart.title" });
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(trigger).toBeFocused();
  } finally {
    await browser.close();
  }
});

test("Closing Wishlist Popup or Drawer restores focus without scrolling the page", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["popup", "drawer"]) {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      });
      await page.setContent(
        `<style>${css}:root{--page-padding:40px}body{min-height:4000px}</style><div id="root"></div>`,
      );
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate(
        (presentation) => window.renderOverlay(presentation),
        mode,
      );
      const trigger = page.getByRole("button", { name: "Open wishlist" });
      const dialog = page.getByRole("dialog", { name: "wishlist.title" });
      for (const dismiss of ["button", "escape"]) {
        await trigger.evaluate((button) => {
          Object.assign(button.style, { position: "absolute", top: "1500px" });
          window.scrollTo(0, 1800);
          button.click();
        });
        await expect(dialog).toBeVisible();
        expect(await page.evaluate(() => window.scrollY)).toBe(1800);
        if (dismiss === "button") {
          await dialog
            .getByRole("button", { name: "accessibility.close" })
            .click();
        } else {
          await page.keyboard.press("Escape");
        }
        await expect(dialog).toHaveCount(0);
        await expect(trigger).toBeFocused();
        expect(await page.evaluate(() => window.scrollY)).toBe(1800);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Add to bag keeps the Popup open and replaces the Drawer with Cart", async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 834, 1440]) {
      for (const mode of ["popup", "drawer"]) {
        const page = await browser.newPage({
          viewport: { width, height: 900 },
        });
        await page.setContent(
          `<style>${css}body{min-height:4000px}</style><div id="root"></div>`,
        );
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate((presentation) => {
          window.renderOverlay(presentation, { withCart: true });
        }, mode);
        const trigger = page.getByRole("button", { name: "Open wishlist" });
        await trigger.evaluate((button) => {
          button.style.position = "fixed";
          window.scrollTo(0, 1800);
        });
        await trigger.click();
        const wishlist = page.getByRole("dialog", { name: "wishlist.title" });
        const add = wishlist
          .getByRole("button", { name: "Add to bag", exact: true })
          .first();
        await add.click();
        const cart = page.getByRole("dialog", { name: "cart.title" });
        const closeCart = cart.getByRole("button", {
          name: "accessibility.closeCart",
        });
        await expect(closeCart).toBeVisible();
        await closeCart.click({ trial: true });
        const openWishlistPopup = page.locator(
          '[role="dialog"][data-wishlist-mode="popup"][data-state="open"]',
        );
        await expect(openWishlistPopup).toHaveCount(mode === "popup" ? 1 : 0);
        if (mode === "drawer") {
          await expect(
            page.locator('[data-wishlist-mode="drawer"]'),
          ).toHaveCount(0);
        }
        expect(await page.evaluate(() => window.scrollY)).toBe(1800);
        if (mode === "popup") {
          await page.keyboard.press("Escape");
        } else {
          await closeCart.click();
        }
        await expect(cart).toHaveCount(0);
        if (mode === "popup") {
          await expect(wishlist).toBeVisible();
          await expect(add).toBeFocused();
          await page.evaluate(() => {
            window.blurBeforeCartOpen = true;
          });
          await wishlist
            .getByRole("button", { name: "Add all to bag" })
            .click();
          await expect(cart).toBeVisible();
          await expect(openWishlistPopup).toHaveCount(1);
          await closeCart.click();
          await expect(cart).toHaveCount(0);
          await expect(wishlist).toBeFocused();
        } else {
          await expect(wishlist).toHaveCount(0);
          await expect(
            page.getByRole("button", { name: "accessibility.openCart" }),
          ).toBeFocused();
        }
        expect(await page.evaluate(() => window.scrollY)).toBe(1800);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("Restoring a saved Wishlist row opens Cart before revalidation removes the row", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["popup", "drawer"]) {
      const page = await browser.newPage({ reducedMotion: "reduce" });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate((presentation) => {
        window.revalidateSavedRows = true;
        window.renderOverlay(presentation, { withCart: true, saved: true });
      }, mode);
      await page.getByRole("button", { name: "Open wishlist" }).click();
      const wishlist = page.getByRole("dialog", { name: "wishlist.title" });
      await wishlist
        .getByRole("link", { name: /wishlist.savedForLater/ })
        .click();
      const restore = wishlist
        .getByRole("button", { name: "Add to bag", exact: true })
        .first();
      await restore.click();
      const cart = page.getByRole("dialog", { name: "cart.title" });
      await expect(cart).toBeVisible();
      await cart
        .getByRole("button", { name: "accessibility.closeCart" })
        .click();
      await expect(cart).toHaveCount(0);
      await expect(wishlist).toHaveCount(mode === "popup" ? 1 : 0);
      await expect(restore).toHaveCount(0);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist overlay uses the active language, Themivo pagination and merchant overrides", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["popup", "drawer"]) {
      const page = await browser.newPage({
        viewport: { width: 834, height: 900 },
      });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate((presentation) => {
        window.settings = { pcardWishlistAppearance: "themivo" };
        window.renderOverlay(presentation, {
          language: "ES",
          nextCursor: "next",
          appearance: {
            shareChannels: ["email"],
            translations: { "list.load_more": "Cargar más" },
          },
        });
      }, mode);
      await page.getByRole("button", { name: "Open wishlist" }).click();
      const dialog = page.locator('[role="dialog"]').first();
      const footer = page.locator('[role="dialog"]').first().locator("footer");
      await expect(
        dialog.getByRole("button", { name: "Cargar más" }),
      ).toBeVisible();
      await dialog
        .getByRole("button", { name: "Nueva lista", exact: true })
        .click();
      const create = page.getByRole("dialog", {
        name: "Nueva lista",
        exact: true,
      });
      await expect(
        create.getByRole("textbox", { name: "Nombre de la lista" }),
      ).toBeVisible();
      await create
        .getByRole("button", { name: "Cancelar", exact: true })
        .click();
      await expect(create).toBeHidden();
      await dialog
        .getByRole("button", {
          name: "Crear enlace para compartir",
          exact: true,
        })
        .click();
      const share = page.getByRole("dialog", {
        name: "Compartir",
        exact: true,
      });
      await expect(
        share.getByRole("button", { name: "Correo electrónico", exact: true }),
      ).toBeVisible();
      await share.getByRole("button", { name: "accessibility.close" }).click();
      await expect(share).toBeHidden();
      await expect(
        footer.getByRole("link", {
          name: "Ver la página de la lista de deseos",
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        footer.getByRole("button", {
          name: "Añadir todo al carrito",
          exact: true,
        }),
      ).toBeVisible();
      await page.setViewportSize({ width: 390, height: 900 });
      await expect(
        footer.getByRole("link", {
          name: "Ver la lista de deseos",
          exact: true,
        }),
      ).toBeVisible();
      await page.evaluate((presentation) => {
        window.renderOverlay(presentation, { language: "FR" });
      }, mode);
      await expect(
        footer.getByRole("link", {
          name: "Voir la liste de souhaits",
          exact: true,
        }),
      ).toBeVisible();
      const visit = footer.getByRole("link", {
        name: "Voir la liste de souhaits",
        exact: true,
      });
      const addAll = footer.getByRole("button", {
        name: "Tout ajouter au panier",
        exact: true,
      });
      const label = addAll.getByText("Tout ajouter au panier", { exact: true });
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(label).toHaveCSS("text-overflow", "ellipsis");
        await expect(label).toHaveCSS("white-space", "nowrap");
        await expect(addAll).toHaveCSS("height", "54px");
        await expect(addAll.locator("svg")).toBeVisible();
        const [linkBox, buttonBox] = await Promise.all([
          visit.boundingBox(),
          addAll.boundingBox(),
        ]);
        assert.ok(linkBox && buttonBox);
        expect(linkBox.y + linkBox.height / 2).toBeCloseTo(
          buttonBox.y + buttonBox.height / 2,
        );
        await expect
          .poll(() =>
            label.evaluate((node) => node.scrollWidth > node.clientWidth),
          )
          .toBe(true);
      }
      await page.evaluate((presentation) => {
        window.renderOverlay(presentation, {
          language: "FR",
          merchantOverrides: {
            wishlist: { addAllToBag: "Ajouter toute la liste" },
          },
        });
      }, mode);
      await expect(
        footer.getByRole("button", {
          name: "Ajouter toute la liste",
          exact: true,
        }),
      ).toBeVisible();
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Popup and Drawer footers match the design and restore eligible saved items", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["popup", "drawer"]) {
      for (const width of [390, 834, 1440]) {
        const page = await browser.newPage({
          viewport: { width, height: 800 },
        });
        await page.setContent(
          `<style>${css}:root{--page-padding:32px;--btn-secondary-bg:#eeece9;--btn-secondary-bg-hover:#e2dfdc}</style><div id="root"></div>`,
        );
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate((presentation) => {
          window.renderOverlay(presentation, { saved: true, withCart: true });
          window.savedItems.push({
            ...window.overlayWishlist.items[2],
            merchandiseId: null,
          });
        }, mode);
        await page.getByRole("button", { name: "Open wishlist" }).click();
        const popup = page.getByRole("dialog", { name: "wishlist.title" });
        const footer = popup.locator("footer");
        const addAll = footer.getByRole("button", {
          name: "Add all to bag",
        });
        const visit = footer.getByRole("link", {
          name: (mode === "popup" ? width !== 390 : width === 834)
            ? "Visit Wishlist Page"
            : "Visit Wishlist",
          exact: true,
        });
        await expect(visit).toHaveAttribute("href", "/wishlist");
        await expect(visit).toHaveCSS("justify-content", "flex-start");
        await expect(footer).toHaveCSS("padding", "16px");
        await expect(footer).toHaveCSS("border-top-width", "0px");
        await expect(addAll).toHaveCSS("height", "54px");
        await expect(addAll).toHaveCSS("line-height", "22.4px");
        await expect(addAll).toHaveCSS(
          "background-color",
          "rgb(238, 236, 233)",
        );
        await expect(addAll.locator("svg")).toHaveCSS("width", "14px");
        const { popupBox, footerBox, visitBox, labelBox, wishlistButton } =
          await footer.evaluate((element, presentation) => {
            const dialog = element.closest('[role="dialog"]');
            const surface =
              presentation === "drawer" ? dialog?.firstElementChild : dialog;
            const link = element.querySelector("a");
            const label = [...(link?.children ?? [])].find(
              (child) => getComputedStyle(child).display !== "none",
            );
            return {
              popupBox: surface?.getBoundingClientRect().toJSON(),
              footerBox: element.getBoundingClientRect().toJSON(),
              visitBox: link?.getBoundingClientRect().toJSON(),
              labelBox: label?.getBoundingClientRect().toJSON(),
              wishlistButton: element
                .querySelector("button")
                ?.getBoundingClientRect()
                .toJSON(),
            };
          }, mode);
        assert.ok(
          popupBox && footerBox && visitBox && labelBox && wishlistButton,
        );
        expect(wishlistButton.width).toBeCloseTo(195);
        expect(footerBox.height).toBeCloseTo(86);
        if (mode === "drawer" && width === 390) {
          expect(footerBox.width).toBeCloseTo(350);
          expect(footerBox.x - popupBox.x).toBeCloseTo(4);
        }
        expect(footerBox.y + footerBox.height).toBeCloseTo(
          popupBox.y + popupBox.height,
        );
        expect(visitBox.x - footerBox.x).toBeCloseTo(16);
        expect(labelBox.x - footerBox.x).toBeCloseTo(16);
        expect(
          footerBox.x +
            footerBox.width -
            wishlistButton.x -
            wishlistButton.width,
        ).toBeCloseTo(16);
        expect(wishlistButton.x - visitBox.x - visitBox.width).toBeCloseTo(12);
        expect(visitBox.y + visitBox.height / 2).toBeCloseTo(
          wishlistButton.y + wishlistButton.height / 2,
          0,
        );
        await popup
          .getByRole("link", { name: /wishlist.savedForLater/ })
          .click();
        await expect(footer.getByRole("link")).toHaveAttribute(
          "href",
          "/wishlist?view=saved",
        );
        await expect(addAll).toBeInViewport();
        await expect(addAll).toHaveCSS(
          "background-color",
          "rgb(238, 236, 233)",
        );
        if (width === 1440) {
          await addAll.hover();
          await expect(addAll).toHaveCSS(
            "background-color",
            "rgb(226, 223, 220)",
          );
        }
        const savedButton = await addAll.boundingBox();
        assert.ok(wishlistButton && savedButton);
        expect(savedButton.width).toBeCloseTo(wishlistButton.width);
        expect(savedButton.height).toBeCloseTo(wishlistButton.height);
        await addAll.click();
        assert.deepEqual(await page.evaluate(() => window.savedTransfer), {
          action: "/api/wishlist/saved-cart",
          method: "post",
          fields: [
            ["intent", "restore"],
            ["productId", "product0"],
            ["variantId", "variant0"],
            ["productId", "product1"],
            ["variantId", "variant1"],
          ],
        });
        await expect(
          page.getByRole("dialog", { name: "cart.title" }),
        ).toBeVisible();
        await expect(
          page.locator(
            '[role="dialog"][data-wishlist-mode="popup"][data-state="open"]',
          ),
        ).toHaveCount(mode === "popup" ? 1 : 0);
        await expect(page.locator('[data-wishlist-mode="drawer"]')).toHaveCount(
          0,
        );
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("Saved for later restores the selected items in Page, Popup and Drawer at every breakpoint", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["page", "popup", "drawer"]) {
      for (const width of [390, 834, 1440]) {
        const page = await browser.newPage({
          viewport: { width, height: 800 },
        });
        await page.setContent(`<style>${css}</style><div id="root"></div>`);
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate((presentation) => {
          if (presentation === "page") {
            const items = [0, 1].map((index) => ({
              productId: `product${index}`,
              variantId: `variant${index}`,
              merchandiseId: `variant${index}`,
              quantity: 1,
              title: `Chair ${index + 1}`,
              handle: `chair-${index + 1}`,
              swatches: [],
            }));
            window.renderWishlist(
              { saveForLater: true },
              { viewingSaved: true, items },
            );
          } else {
            window.renderOverlay(presentation, { saved: true, withCart: true });
          }
        }, mode);
        const dialog =
          mode === "page"
            ? page.getByRole("region", { name: "wishlist.title" })
            : page.getByRole("dialog", { name: "wishlist.title" });
        if (mode !== "page") {
          await page.getByRole("button", { name: "Open wishlist" }).click();
          await dialog
            .getByRole("link", { name: /wishlist.savedForLater/ })
            .click();
        }
        await dialog
          .getByRole("button", { name: "wishlist.select", exact: true })
          .click();
        const restore = dialog.getByRole("button", {
          name: "wishlist.moveToCart",
          exact: true,
        });
        await expect(restore).toBeDisabled();
        await dialog
          .getByRole("button", { name: "wishlist.selectAll", exact: true })
          .click();
        await expect(
          dialog.getByRole("button", {
            name: "wishlist.selectItem",
            pressed: true,
          }),
        ).toHaveCount(2);
        await expect(restore).toBeEnabled();
        await page.evaluate(() => window.setCartAtLimit(true));
        const blocked = dialog
          .getByRole("button", { name: "wishlist.selectItem", exact: true })
          .first();
        await expect(blocked).toBeEnabled();
        await expect(blocked).toHaveAttribute("aria-pressed", "true");
        await dialog
          .getByRole("button", { name: "wishlist.selectAll", exact: true })
          .click();
        await expect(
          dialog.getByRole("button", {
            name: "wishlist.selectItem",
            pressed: true,
          }),
        ).toHaveCount(2);
        await expect(restore).toBeEnabled();
        await restore.click();
        assert.deepEqual(await page.evaluate(() => window.savedTransfer), {
          action: "/api/wishlist/saved-cart",
          method: "post",
          fields: [
            ["intent", "restore"],
            ["productId", "product1"],
            ["variantId", "variant1"],
          ],
        });
        if (mode === "page") {
          await expect(restore).toBeHidden();
          await expect(
            dialog.getByRole("button", {
              name: "wishlist.select",
              exact: true,
            }),
          ).toBeVisible();
        } else {
          await expect(
            page.getByRole("dialog", { name: "cart.title" }),
          ).toBeVisible();
          await expect(
            page.locator(
              '[role="dialog"][data-wishlist-mode="popup"][data-state="open"]',
            ),
          ).toHaveCount(mode === "popup" ? 1 : 0);
          await expect(
            page.locator('[data-wishlist-mode="drawer"]'),
          ).toHaveCount(0);
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("The Wishlist item Move to submenu accepts pointer and touch selection", async () => {
  const browser = await chromium.launch();
  try {
    for (const { mode, width, touch } of [
      { mode: "popup", width: 1440, touch: false },
      { mode: "drawer", width: 1440, touch: false },
      { mode: "popup", width: 390, touch: true },
    ]) {
      const page = await browser.newPage({
        viewport: { width, height: 800 },
        hasTouch: touch,
      });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate(
        (presentation) => window.renderOverlay(presentation),
        mode,
      );
      await page.getByRole("button", { name: "Open wishlist" }).click();
      const popup = page.getByRole("dialog", { name: "wishlist.title" });
      await popup
        .getByRole("button", { name: "wishlist.listOptions" })
        .first()
        .click();

      const move = page.getByRole("menuitem", {
        name: "wishlist.moveTo",
        exact: true,
      });
      if (touch) {
        await move.tap();
      } else {
        await move.hover();
      }
      const saved = page.getByRole("menuitem", {
        name: /wishlist.savedForLater/,
      });
      await expect(saved).toBeVisible();
      if (touch) {
        await saved.tap();
      } else {
        const target = await saved.boundingBox();
        assert.ok(target);
        await page.mouse.move(
          target.x + target.width / 2,
          target.y + target.height / 2,
          { steps: 12 },
        );
        await expect(saved).toHaveAttribute("data-highlighted", "");
        await page.mouse.down();
        await page.mouse.up();
      }
      const mutation = await page.evaluate(() => window.wishlistMutation);
      assert.deepEqual(mutation, {
        action: "/wishlist",
        method: "post",
        fields: [
          ["listId", "main"],
          ["intent", "move-items"],
          ["toListId", "saved"],
          ["item", "product0:variant0"],
        ],
      });
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Page keeps the count and ordered actions below the title on mobile and tablet", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() =>
      window.renderWishlist({ allowLayoutSwitch: true }, { custom: true }),
    );
    const summary = page
      .getByRole("heading", { name: "My Wishlist", exact: true })
      .locator("../..");
    for (const width of [430, 834]) {
      await page.setViewportSize({ width, height: 900 });
      for (const layout of ["grid", "list"]) {
        await page
          .getByRole("button", { name: `wishlist.${layout}`, exact: true })
          .click();
        const metrics = await summary.evaluate((el) => {
          const title = el.querySelector("h2").getBoundingClientRect();
          const count = el.querySelector("span");
          const box = count.getBoundingClientRect();
          return {
            gap: box.top - title.bottom,
            transform: getComputedStyle(count).textTransform,
            end: box.right,
            center: box.top + box.height / 2,
            icons: [...el.querySelectorAll("button")].map((button) => ({
              name: button.getAttribute("aria-label"),
              ...button.querySelector("svg").getBoundingClientRect().toJSON(),
            })),
          };
        });
        expect(metrics.gap).toBeCloseTo(2);
        expect(metrics.transform).toBe("uppercase");
        expect(metrics.icons.map((icon) => icon.name)).toEqual([
          "Create share link",
          "wishlist.rename",
          "wishlist.delete",
        ]);
        let edge = metrics.end;
        for (const [index, icon] of metrics.icons.entries()) {
          expect(icon.width).toBe(16);
          expect(icon.left - edge).toBeCloseTo(index === 0 ? 16 : 8);
          expect(icon.top + icon.height / 2).toBeCloseTo(metrics.center, 1);
          edge = icon.right;
        }
      }
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Page switches between responsive Grid and horizontal List cards", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() =>
      window.renderWishlist({ allowLayoutSwitch: true, saveForLater: true }),
    );
    const card = page.getByRole("listitem").first();
    const columns = () =>
      card.evaluate(
        (el) =>
          getComputedStyle(el.parentElement).gridTemplateColumns.split(" ")
            .length,
      );
    for (const width of [430, 767, 768, 834, 1032, 1033]) {
      await page.setViewportSize({ width, height: 900 });
      await page
        .getByRole("button", { name: "wishlist.grid", exact: true })
        .click();
      expect(await columns()).toBe(width < 768 ? 2 : width < 1033 ? 3 : 4);
      await page
        .getByRole("button", { name: "wishlist.list", exact: true })
        .click();
      expect(await columns()).toBe(width < 1033 ? 1 : 2);
      const [image, info, actions] = await card
        .locator(":scope > div")
        .evaluateAll((nodes) =>
          nodes.map((n) => n.getBoundingClientRect().toJSON()),
        );
      expect(image.width).toBe(width < 768 ? 142 : 168);
      expect(info.left - image.right).toBeCloseTo(24);
      if (width < 768) {
        expect(actions.top - image.bottom).toBeCloseTo(16);
        expect(actions.left).toBe(image.left);
      } else {
        expect(actions.left - info.right).toBeCloseTo(24);
        if (width < 1033) {
          expect(actions.width).toBe(200);
        }
      }
      await expect(
        card.getByRole("button", { name: "Move", exact: true }),
      ).toBeVisible();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Page Grid switches to the bag icon when the purchase label cannot fit", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(
      `<style>${css}:root{--body-base-size:14px}</style><div id="root"></div>`,
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const font = await readFile(
      `${root}node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2`,
    );
    await page.evaluate(async (base64) => {
      document.fonts.add(
        await new FontFace(
          "DM Sans Variable",
          `url(data:font/woff2;base64,${base64})`,
          { weight: "100 900" },
        ).load(),
      );
      window.renderWishlist({ allowLayoutSwitch: true, saveForLater: true });
    }, font.toString("base64"));
    const row = page.getByRole("listitem").first();
    for (const [layout, widths, names] of [
      ["grid", [320, 360, 390, 414, 430], ["Add to bag"]],
      ["list", [1033, 1080, 1152, 1440], ["Add to bag", "Move"]],
    ]) {
      await page
        .getByRole("button", { name: `wishlist.${layout}`, exact: true })
        .click();
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        for (const name of names) {
          const button = row.getByRole("button", { name, exact: true });
          await expect(button).toHaveCSS("height", "54px");
          const label = button.locator("span").first();
          if (layout === "grid" && width <= 360) {
            await expect(label).toHaveClass("sr-only");
            await expect(button.locator("svg")).toBeVisible();
          } else {
            await expect(label).not.toHaveClass(/sr-only/);
            const fits = await label.evaluate(
              (element) =>
                element.scrollWidth <= element.clientWidth &&
                element.clientHeight <= 28,
            );
            assert.ok(fits, `${name} should fit in ${layout} at ${width}px`);
          }
        }
        if (layout === "list") {
          await expect(row.locator(":scope > div").first()).toHaveCSS(
            "width",
            "168px",
          );
        }
      }
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Page list rows size the Move control beside the options button", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    await page.setContent(
      `<style>${css}:root{--body-base-size:14px;--radius-sm:8px;--btn-outline-border:#b1b0af;--btn-outline-text:#343231}</style><div id="root"></div>`,
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() =>
      window.renderWishlist({ allowLayoutSwitch: true, saveForLater: true }),
    );
    await page
      .getByRole("button", { name: "wishlist.list", exact: true })
      .click();
    const row = page.getByRole("listitem").first();
    const move = row.getByRole("button", { name: "Move", exact: true });
    const options = row.getByRole("button", { name: "wishlist.listOptions" });
    const bag = row.getByRole("button", { name: "Add to bag", exact: true });
    const imageFrame = row.locator(":scope > div").first();
    await expect(imageFrame).toHaveCSS("width", "168px");
    await expect(imageFrame).toHaveCSS("height", "168px");
    const title = row
      .locator(":scope > div")
      .nth(1)
      .getByRole("link", { name: "Chair", exact: true });
    await expect(title).toHaveCSS("font-size", "14px");
    await expect(title).toHaveCSS("line-height", "22.4px");
    await expect(bag).toHaveText("Add to bag");
    await expect(bag.locator("svg")).toHaveCSS("width", "14px");
    await expect(bag).toHaveCSS("gap", "8px");
    await expect(move).toHaveCSS("height", "54px");
    await expect(move).toHaveCSS("font-family", /DM Sans/);
    await expect(move).toHaveCSS("font-size", "14px");
    await expect(move).toHaveCSS("font-weight", "600");
    await expect(move).toHaveCSS("letter-spacing", "0.28px");
    await expect(move).toHaveCSS("border-radius", "8px");
    await expect(move).toHaveCSS("border-top-color", "rgb(177, 176, 175)");
    await expect(move.locator("svg")).toHaveCSS("width", "14px");
    await expect(options.locator("svg")).toHaveCSS("width", "14px");
    const labelBox = await move.locator("span").boundingBox();
    const caretBox = await move.locator("svg").boundingBox();
    assert.ok(labelBox && caretBox);
    expect(caretBox.x - labelBox.x - labelBox.width).toBeCloseTo(8);
    const [moveBox, optionsBox, bagBox] = await Promise.all([
      move.boundingBox(),
      options.boundingBox(),
      bag.boundingBox(),
    ]);
    assert.ok(moveBox && optionsBox && bagBox);
    expect(optionsBox.y).toBeCloseTo(moveBox.y);
    expect(optionsBox.x - moveBox.x - moveBox.width).toBeCloseTo(10);
    expect(moveBox.width + optionsBox.width + 10).toBeCloseTo(bagBox.width);
    for (const [width, moveWidth] of [
      [320, 84],
      [359, 84],
      [360, 104],
      [430, 104],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(move).toHaveCSS("width", `${moveWidth}px`);
      await expect(options).toHaveCSS("width", "54px");
      const buttons = await Promise.all(
        [bag, move, options].map((button) => button.boundingBox()),
      );
      for (const button of buttons) {
        assert.ok(button);
        expect(button.height).toBe(54);
        expect(button.y).toBeCloseTo(buttons[0].y);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await move.click();
    await page
      .getByRole("menuitem", { name: /wishlist.savedForLater/ })
      .click();
    const mutation = await page.evaluate(() => window.wishlistMutation);
    assert.equal(mutation.action, "/wishlist");
    assert.deepEqual(mutation.fields, [
      ["listId", "main"],
      ["intent", "move-items"],
      ["toListId", "saved"],
      ["item", "product:variant"],
    ]);
  } finally {
    await browser.close();
  }
});

test("Tablet Wishlist Popup switches directly between a row's Move and options menus", async () => {
  const browser = await chromium.launch({ channel: "chromium" });
  try {
    const page = await browser.newPage({
      viewport: { width: 834, height: 800 },
      hasTouch: true,
    });
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() => window.renderOverlay("popup"));
    await page.getByRole("button", { name: "Open wishlist" }).tap();
    const popup = page.getByRole("dialog", { name: "wishlist.title" });
    await popup
      .getByRole("button", { name: "wishlist.list", exact: true })
      .tap();
    const row = popup.locator("li").filter({
      has: page.locator('a[href="/products/chair-1"]'),
    });
    const move = row
      .locator('button[aria-haspopup="menu"]')
      .filter({ hasText: "Move" });
    const options = row.locator('button[aria-label="wishlist.listOptions"]');
    const saved = popup.getByRole("menuitem", {
      name: /wishlist.savedForLater/,
    });
    const deleteItem = popup.getByRole("menuitem", {
      name: "wishlist.deleteSelected",
    });

    // Let the old menu's deferred focus restoration run before checking the new menu.
    const afterMenuSwitch = () =>
      page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );

    await move.tap({ timeout: 3000 });
    await expect(saved).toBeVisible();
    await options.tap({ timeout: 2000 });
    await afterMenuSwitch();
    await expect(deleteItem).toBeVisible();
    await expect(saved).toBeHidden();
    await expect(move).toHaveAttribute("aria-expanded", "false");
    await move.tap({ timeout: 2000 });
    await afterMenuSwitch();
    await expect(saved).toBeVisible();
    await expect(deleteItem).toBeHidden();
    await expect(options).toHaveAttribute("aria-expanded", "false");

    await popup.getByRole("heading", { name: "My Wishlist" }).tap();
    await expect(saved).toBeHidden();
    await expect(move).toHaveAttribute("aria-expanded", "false");
    await expect(popup).toBeVisible();
  } finally {
    await browser.close();
  }
});

test("Mobile Wishlist Popup keeps Add to bag on one line in list view", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 800 },
    });
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() => window.renderOverlay("popup"));
    await page.getByRole("button", { name: "Open wishlist" }).click();
    const popup = page.getByRole("dialog", { name: "wishlist.title" });
    await popup
      .getByRole("button", { name: "wishlist.list", exact: true })
      .click();
    const row = popup.getByRole("listitem").first();
    const bag = row.getByRole("button", { name: "Add to bag", exact: true });
    const label = bag.locator("span");
    const move = row.getByRole("button", { name: "Move", exact: true });
    const options = row.getByRole("button", { name: "wishlist.listOptions" });
    await expect(bag).toHaveCSS("width", "138px");
    await expect(bag).toHaveCSS("height", "54px");
    await expect(label).toHaveCSS("white-space", "nowrap");
    expect(
      await label.evaluate((node) => node.scrollWidth <= node.clientWidth),
    ).toBe(true);
    const [bagBox, moveBox, optionsBox] = await Promise.all([
      bag.boundingBox(),
      move.boundingBox(),
      options.boundingBox(),
    ]);
    assert.ok(bagBox && moveBox && optionsBox);
    expect(moveBox.y).toBe(bagBox.y);
    expect(optionsBox.y).toBe(bagBox.y);
    expect(moveBox.x - bagBox.x - bagBox.width).toBe(10);
    expect(optionsBox.x - moveBox.x - moveBox.width).toBe(10);
    await page.setViewportSize({ width: 320, height: 800 });
    await expect(label).toHaveCSS("white-space", "nowrap");
    expect(
      await label.evaluate((node) => node.scrollWidth <= node.clientWidth),
    ).toBe(true);
  } finally {
    await browser.close();
  }
});

test("Wishlist Drawer keeps Add to bag and the options button the same height on tablet and desktop", async () => {
  const fontData = await readFile(
    `${root}node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2`,
    "base64",
  );
  const browser = await chromium.launch();
  try {
    for (const width of [834, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.setContent(
        `<style>${css}:root{--page-padding:32px;--body-base-size:14px;--color-text:#343231;--btn-secondary-text:#24211e}</style><div id="root"></div>`,
      );
      await page.evaluate(async (base64) => {
        const bytes = Uint8Array.from(atob(base64), (character) =>
          character.charCodeAt(0),
        );
        const font = await new FontFace("Wishlist DM Sans", bytes, {
          weight: "100 1000",
        }).load();
        document.fonts.add(font);
        document.documentElement.style.setProperty(
          "--font-dm-sans",
          '"Wishlist DM Sans"',
        );
      }, fontData);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate(() =>
        window.renderOverlay("drawer", {
          appearance: { translations: { "list.add_to_cart": "Add to cart" } },
        }),
      );
      await page.getByRole("button", { name: "Open wishlist" }).click();
      const drawer = page.getByRole("dialog", { name: "wishlist.title" });
      await expect(
        drawer.getByRole("button", { name: "Add all to bag", exact: true }),
      ).toBeVisible();
      const item = drawer.getByRole("listitem").first();
      for (const layout of ["grid", "list"]) {
        await drawer
          .getByRole("button", { name: `wishlist.${layout}`, exact: true })
          .click();
        const bag = item.getByRole("button", {
          name: "Add to bag",
          exact: true,
        });
        const options = item.getByRole("button", {
          name: "wishlist.listOptions",
        });
        const label = bag.locator("span");
        if (layout === "grid") {
          await expect(bag).toHaveCSS("padding-inline", "8px");
        }
        await expect(bag).toHaveCSS(
          "column-gap",
          layout === "grid" ? "4px" : "8px",
        );
        await expect(bag).toHaveCSS("height", "54px");
        await expect(options).toHaveCSS("height", "54px");
        await expect(label).toHaveCSS("color", "rgb(52, 50, 49)");
        await expect(bag.locator("svg")).toHaveCSS("color", "rgb(52, 50, 49)");
        await expect(label).toHaveCSS("white-space", "nowrap");
        expect(
          await label.evaluate((node) => node.scrollWidth <= node.clientWidth),
        ).toBe(true);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Popup fits Add to bag on one line in tablet grid and list views", async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [768, 834, 1032]) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate(() => window.renderOverlay("popup"));
      await page.getByRole("button", { name: "Open wishlist" }).click();
      const popup = page.getByRole("dialog", { name: "wishlist.title" });
      for (const layout of ["grid", "list"]) {
        const layoutButton = popup.getByRole("button", {
          name: `wishlist.${layout}`,
          exact: true,
        });
        await layoutButton.click();
        await expect(layoutButton).toHaveAttribute("aria-pressed", "true");
        const bag = popup
          .getByRole("button", { name: "Add to bag", exact: true })
          .first();
        const label = bag.locator("span");
        await expect(bag).toHaveCSS("padding-inline", "16px");
        await expect(label).toHaveCSS("white-space", "nowrap");
        expect(
          await label.evaluate((node) => node.scrollWidth <= node.clientWidth),
        ).toBe(true);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist purchase labels follow the selected Appearance in Page, Popup and Drawer", async () => {
  const browser = await chromium.launch();
  try {
    for (const surface of ["page", "popup", "drawer"]) {
      const page = await browser.newPage({
        viewport: { width: 834, height: 900 },
      });
      await page.setContent(
        `<style>${css}:root{--body-base-size:14px;--page-padding:32px}</style><div id="root"></div>`,
      );
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      const render = (design, dashboardLabel) =>
        page.evaluate(
          ({ surface, design, dashboardLabel }) => {
            window.settings = { pcardWishlistAppearance: design };
            const appearance = {
              translations: dashboardLabel
                ? { "list.add_to_cart": dashboardLabel }
                : {},
            };
            if (surface === "page") {
              window.renderWishlist(appearance);
            } else {
              window.renderOverlay(surface, { appearance });
            }
          },
          { surface, design, dashboardLabel },
        );
      await render("aspen", "Add to cart");
      if (surface !== "page") {
        await page.getByRole("button", { name: "Open wishlist" }).click();
      }
      const aspen = page
        .getByRole("button", { name: "Add to bag", exact: true })
        .first();
      await expect(aspen).toBeVisible();
      for (const label of ["Add to cart", "Put in my cart"]) {
        await render("themivo", label);
        await expect(
          page.getByRole("button", { name: label, exact: true }).first(),
        ).toBeVisible();
        await expect(aspen).toHaveCount(0);
      }
      await render("aspen", "Put in my cart");
      await expect(aspen).toBeVisible();
      await render("themivo", undefined);
      await expect(aspen).toBeVisible();
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Compact Wishlist grids center the bag icon and preserve the translated purchase label", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["page", "popup", "drawer"]) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 900 },
      });
      await page.setContent(
        `<style>${css}:root{--body-base-size:14px;--page-padding:20px}</style><div id="root"></div>`,
      );
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate((presentation) => {
        window.settings = { pcardWishlistAppearance: "themivo" };
        const appearance = {
          translations: { "list.add_to_cart": "Añadir al carrito" },
        };
        if (presentation === "page") {
          window.renderWishlist(appearance);
        } else {
          window.renderOverlay(presentation, { appearance });
        }
      }, mode);
      if (mode !== "page") {
        await page.getByRole("button", { name: "Open wishlist" }).click();
      }
      const bag = page
        .getByRole("button", { name: "Añadir al carrito", exact: true })
        .first();
      const actions = page
        .getByRole("button", { name: "wishlist.listOptions" })
        .first();
      const label = bag.locator("span[title]");
      await expect(label).toHaveAttribute("title", "Añadir al carrito");
      const icon = bag.locator("svg");
      await expect(icon).toBeVisible();
      await expect(bag).toHaveCSS("height", "54px");
      await expect(actions).toHaveCSS("height", "54px");

      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(label).toHaveCSS("position", "absolute");
        await expect(icon).toHaveCSS("width", "14px");
        await expect(icon).toHaveCSS("height", "14px");
        const offset = await bag.evaluate((button) => {
          const bounds = button.getBoundingClientRect();
          const iconBounds = button
            .querySelector("svg")
            .getBoundingClientRect();
          return [
            iconBounds.x + iconBounds.width / 2 - (bounds.x + bounds.width / 2),
            iconBounds.y +
              iconBounds.height / 2 -
              (bounds.y + bounds.height / 2),
          ];
        });
        expect(offset[0]).toBeCloseTo(0, 0);
        expect(offset[1]).toBeCloseTo(0, 0);
      }

      await page.setViewportSize({
        width: mode === "page" ? 1440 : 834,
        height: 900,
      });
      await expect(label).toHaveCSS("position", "static");
      if (mode === "page") {
        await expect
          .poll(() =>
            label.evaluate((node) => node.scrollWidth <= node.clientWidth),
          )
          .toBe(true);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Mobile Wishlist Popup spaces its selection row from the summary and bulk actions", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 800 },
    });
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() => window.renderOverlay("popup"));
    await page.getByRole("button", { name: "Open wishlist" }).click();
    const popup = page.getByRole("dialog", { name: "wishlist.title" });
    await popup
      .getByRole("button", { name: "wishlist.select", exact: true })
      .click();

    const summary = await popup
      .getByRole("heading", { name: "My Wishlist" })
      .locator("../..")
      .boundingBox();
    const cancel = await popup
      .getByRole("button", { name: "actions.cancel", exact: true })
      .boundingBox();
    const selectAll = await popup
      .getByRole("button", { name: "Select loaded items", exact: true })
      .boundingBox();
    const bulkAdd = await popup
      .getByRole("button", { name: "Add to bag", exact: true })
      .first()
      .boundingBox();
    assert.ok(summary && cancel && selectAll && bulkAdd);
    expect(cancel.height).toBe(54);
    expect(selectAll.height).toBe(54);
    expect(selectAll.y).toBe(cancel.y);
    expect(cancel.y - summary.y - summary.height).toBeCloseTo(16);
    expect(bulkAdd.y - cancel.y - cancel.height).toBeCloseTo(12);
  } finally {
    await browser.close();
  }
});

test("Wishlist selection turns the whole card into one control in each layout and viewport", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["page", "popup", "drawer"]) {
      for (const width of [390, 834, 1440]) {
        const page = await browser.newPage({
          viewport: { width, height: 800 },
        });
        await page.setContent(
          `<style>${css}:root{--body-base-size:14px;--color-text:#343231;--color-text-subtle:#524b46;--color-line:#9d9d9d;--radius-sm:8px;--color-text-inverse:#fef4eb}</style><div id="root"></div>`,
        );
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate((presentation) => {
          if (presentation === "page") {
            window.renderWishlist({
              allowLayoutSwitch: true,
              saveForLater: true,
            });
          } else {
            window.renderOverlay(presentation);
          }
        }, mode);
        if (mode !== "page") {
          await page.getByRole("button", { name: "Open wishlist" }).click();
        }
        const wishlist =
          mode === "page"
            ? page.getByRole("region", { name: "wishlist.title" })
            : page.getByRole("dialog", { name: "wishlist.title" });
        const card = wishlist.getByRole("list").getByRole("listitem").first();
        if (mode === "page") {
          for (const allowLayoutSwitch of [false, true]) {
            await page.evaluate((allowLayoutSwitch) => {
              window.renderWishlist({ allowLayoutSwitch, saveForLater: true });
            }, allowLayoutSwitch);
            const select = wishlist.getByRole("button", {
              name: "wishlist.select",
              exact: true,
            });
            await expect(select).toBeVisible();
            await expect(select).toHaveCSS("height", "54px");
            await expect(select).toHaveCSS("font-weight", "400");
            await select.click();
            await expect(
              card.getByRole("button", { name: "wishlist.selectItem" }),
            ).toHaveAttribute("aria-pressed", "false");
            await wishlist
              .getByRole("button", { name: "actions.cancel" })
              .click();
          }
        }
        for (const layout of ["grid", "list"]) {
          await wishlist
            .getByRole("button", { name: `wishlist.${layout}`, exact: true })
            .click();
          await expect(
            card.getByRole("button", { name: "Add to bag", exact: true }),
          ).toBeVisible();
          await card
            .getByRole("button", { name: "wishlist.listOptions" })
            .click();
          await page
            .getByRole("menuitem", { name: "wishlist.selectMultiple" })
            .click();

          const selectCard = card.getByRole("button", {
            name: "wishlist.selectItem",
          });
          await expect(card.locator(":scope > div[inert]")).toHaveCount(3);
          await expect(card.locator(":scope > button")).toHaveCount(1);
          await expect(selectCard).toHaveAttribute("aria-pressed", "true");
          const tickbox = card
            .locator(":scope > div")
            .first()
            .locator('span[aria-hidden="true"]');
          await expect(tickbox).toHaveCSS("width", "20px");
          await expect(tickbox).toHaveCSS("height", "20px");
          await expect(tickbox).toHaveCSS("border-radius", "8px");
          await expect(tickbox).toHaveCSS("border-width", "1px");
          await expect(tickbox).toHaveCSS("border-color", "rgb(157, 157, 157)");
          await expect(tickbox).toHaveCSS(
            "background-color",
            "rgb(82, 75, 70)",
          );
          await expect(tickbox).toHaveCSS("color", "rgb(254, 244, 235)");
          await expect(tickbox.locator("svg")).toHaveCSS("width", "16px");
          await expect(tickbox.locator("svg")).toHaveCSS("height", "16px");
          await expect(selectCard).toHaveCSS("box-shadow", "none");
          await selectCard.focus();
          await card
            .locator("a")
            .first()
            .evaluate((link) => link.focus());
          await expect(selectCard).toBeFocused();
          await page.keyboard.press("Space");
          await expect(selectCard).toHaveAttribute("aria-pressed", "false");
          await expect(tickbox.locator("svg")).toHaveCount(0);
          await expect(tickbox).toHaveCSS("border-radius", "8px");
          await expect(tickbox).toHaveCSS(
            "background-color",
            "rgb(82, 75, 70)",
          );
          const actions = card.locator(":scope > div").last();
          await actions.scrollIntoViewIfNeeded();
          const bounds = await actions.boundingBox();
          assert.ok(bounds && bounds.height > 0);
          await page.mouse.click(
            bounds.x + bounds.width / 2,
            bounds.y + bounds.height / 2,
          );
          await expect(selectCard).toHaveAttribute("aria-pressed", "true");

          await wishlist
            .getByRole("button", { name: "actions.cancel" })
            .click();
          await expect(selectCard).toHaveCount(0);
          await expect(page.getByRole("menu")).toHaveCount(0);
          await expect(
            card.getByRole("button", { name: "wishlist.listOptions" }),
          ).toBeVisible();
          await expect(card.getByRole("link").first()).toBeVisible();
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Select truncates a long label beside Grid/List", async () => {
  const browser = await chromium.launch();
  try {
    const label = "Sélectionner les produits de votre liste de souhaits";
    for (const mode of ["popup", "drawer"]) {
      const page = await browser.newPage({
        viewport: { width: 320, height: 900 },
      });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate(
        ({ label: translatedLabel, mode: presentation }) => {
          window.renderOverlay(presentation, {
            language: "FR",
            merchantOverrides: { wishlist: { select: translatedLabel } },
          });
        },
        { label, mode },
      );
      await page.getByRole("button", { name: "Open wishlist" }).click();
      const dialog = page.getByRole("dialog", { name: "Liste de souhaits" });
      const select = dialog.getByRole("button", { name: label, exact: true });
      const grid = dialog.getByRole("button", { name: "Grille", exact: true });
      const text = select.getByText(label, { exact: true });
      await expect(text).toHaveCSS("text-overflow", "ellipsis");
      await expect(text).toHaveAttribute("title", label);
      await expect(select).toHaveCSS("height", "54px");
      await expect(select.locator("svg")).toBeVisible();
      await expect
        .poll(() =>
          text.evaluate((node) => node.scrollWidth > node.clientWidth),
        )
        .toBe(true);
      const [selectBox, gridBox] = await Promise.all([
        select.boundingBox(),
        grid.boundingBox(),
      ]);
      assert.ok(selectBox && gridBox);
      expect(selectBox.y).toBeCloseTo(gridBox.y);
      expect(selectBox.x + selectBox.width).toBeLessThan(gridBox.x);
      await select.click();
      await expect(
        dialog.getByRole("button", { name: "Annuler", exact: true }),
      ).toBeVisible();
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Mobile Wishlist Page keeps Select and Grid/List together when the list title wraps", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    for (const [width, name, wrapped] of [
      [600, "Home", false],
      [320, "Home", true],
      [600, "Home", false],
      [600, "Favorite designs for the living room and dining room", true],
      [430, "Favorite designs for the living room and dining room", true],
      [320, "Furniture".repeat(12), true],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(
        (listName) =>
          window.renderWishlist(
            { allowLayoutSwitch: true },
            { name: listName },
          ),
        name,
      );
      const heading = page.getByRole("heading", { name, exact: true });
      await expect(heading).toBeVisible();
      const summary = await heading.locator("../..").boundingBox();
      const select = page.getByRole("button", {
        name: "wishlist.select",
        exact: true,
      });
      await expect(select.locator("..")).toHaveCSS(
        "justify-content",
        wrapped ? "space-between" : "flex-end",
      );
      const button = await select.boundingBox();
      const toggle = await page
        .getByRole("group", { name: "wishlist.layout" })
        .boundingBox();
      expect(toggle.y).toBeCloseTo(button.y);
      expect(toggle.x + toggle.width).toBeCloseTo(width - 16);
      expect(toggle.x - button.x - button.width).toBeGreaterThanOrEqual(11.99);
      if (wrapped) {
        expect(button.y - summary.y - summary.height).toBeCloseTo(12);
        expect(button.x).toBeCloseTo(summary.x);
      } else {
        expect(toggle.x - button.x - button.width).toBeCloseTo(12);
        expect(button.x - summary.x - summary.width).toBeGreaterThanOrEqual(12);
      }
      await select.click();
      const cancel = page.getByRole("button", {
        name: "actions.cancel",
        exact: true,
      });
      await expect(cancel).toBeVisible();
      await cancel.click();
      await expect(select).toBeVisible();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist toolbar groups Select and Grid/List based on available space", async () => {
  const browser = await chromium.launch();
  const longName = "Favorite designs for the living room and dining room";
  try {
    for (const [mode, width, name] of [
      ["popup", 834, "My wishlist"],
      ["popup", 390, longName],
      ["popup", 834, longName],
      ["drawer", 480, "Home"],
      ["drawer", 1440, "Home"],
      ["drawer", 390, longName],
      ["drawer", 834, longName],
      ["drawer", 1440, longName],
    ]) {
      const page = await browser.newPage({
        reducedMotion: "reduce",
        viewport: { width, height: 800 },
      });
      await page.setContent(
        `<style>${css}:root{--page-padding:32px;--body-base-size:14px}</style><div id="root"></div>`,
      );
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate(
        ({ presentation, listName }) =>
          window.renderOverlay(presentation, {
            name: listName,
            merchantOverrides:
              listName === "Home"
                ? { wishlist: { select: "Select", itemCount: "18 items" } }
                : undefined,
          }),
        { presentation: mode, listName: name },
      );
      await page.getByRole("button", { name: "Open wishlist" }).click();
      const dialog = page.getByRole("dialog", { name: "wishlist.title" });
      const summary = dialog.getByRole("heading", { name }).locator("../..");
      const select = dialog.getByRole("button", {
        name: name === "Home" ? "Select" : "wishlist.select",
        exact: true,
      });
      const switcher = dialog.getByRole("group", { name: "wishlist.layout" });
      await expect(select).toBeVisible();
      const tools = switcher.locator("..");
      await page.evaluate(() => document.fonts.ready);
      // Sample all related bounds in the same render frame. Separate protocol
      // calls can straddle the responsive toolbar's ResizeObserver update.
      const [summaryBox, selectBox, switchBox, toolsBox] = await tools.evaluate(
        (element) => [
          element.previousElementSibling?.getBoundingClientRect().toJSON(),
          element.querySelector("button")?.getBoundingClientRect().toJSON(),
          element.querySelector("fieldset")?.getBoundingClientRect().toJSON(),
          element.getBoundingClientRect().toJSON(),
        ],
      );
      assert.ok(summaryBox && selectBox && switchBox && toolsBox);
      expect(selectBox.y).toBeCloseTo(switchBox.y);
      expect(selectBox.x + selectBox.width).toBeLessThan(switchBox.x);
      if (name === longName) {
        expect(selectBox.y - summaryBox.y - summaryBox.height).toBeCloseTo(12);
        expect(selectBox.x).toBeCloseTo(summaryBox.x, 0);
      } else {
        expect(selectBox.y + selectBox.height / 2).toBeCloseTo(
          summaryBox.y + summaryBox.height / 2,
          0,
        );
        expect(switchBox.x - selectBox.x - selectBox.width).toBeCloseTo(12);
      }
      expect(switchBox.x + switchBox.width).toBeCloseTo(
        toolsBox.x + toolsBox.width,
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist overlays keep their tabs and responsive lists usable without leaving the current page", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["popup", "drawer"]) {
      const { selectAllLabel, visibleItems } = {
        popup: {
          selectAllLabel: "Select loaded items",
          visibleItems: 8,
        },
        drawer: {
          selectAllLabel: "wishlist.selectAll",
          visibleItems: 18,
        },
      }[mode];
      for (const width of [390, 834, 1440]) {
        const page = await browser.newPage({
          viewport: { width, height: 800 },
        });
        await page.setContent(
          `<style>${css}:root{--color-background:white;--page-padding:32px;--body-base-size:14px}</style><div id="root"></div>`,
        );
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate(
          (presentation) => window.renderOverlay(presentation),
          mode,
        );
        const trigger = page.getByRole("button", { name: "Open wishlist" });
        await trigger.click();
        const dialog = page.getByRole("dialog", { name: "wishlist.title" });
        await expect(
          dialog.getByText("Chair 1", { exact: true }),
        ).toBeVisible();
        const listTabs = dialog.getByRole("navigation", {
          name: "wishlist.lists",
        });
        await expect(listTabs).toHaveCSS("overflow-x", "auto");
        await expect(listTabs).toHaveCSS("scrollbar-width", "none");
        const grid = dialog.getByRole("list");
        const columns = () =>
          grid.evaluate(
            (node) =>
              getComputedStyle(node).gridTemplateColumns.split(" ").length,
          );
        if (mode === "popup") {
          const bag = grid
            .getByRole("button", { name: "Add to bag", exact: true })
            .first();
          await expect(bag).toHaveCSS("height", "54px");
          await expect(bag).toHaveCSS(
            "padding-inline",
            { 390: "8px", 834: "16px", 1440: "24px" }[width],
          );
          await expect(bag).toHaveCSS("gap", "8px");
          await expect(bag).toHaveCSS("font-family", /DM Sans/);
          await expect(bag).toHaveCSS("font-size", "14px");
          await expect(bag).toHaveCSS("font-weight", "600");
          await expect(bag).toHaveCSS("letter-spacing", "0.28px");
          await expect(bag.locator("svg")).toHaveCSS("width", "14px");
          const row = await bag.locator("xpath=ancestor::li").boundingBox();
          const button = await bag.boundingBox();
          expect(row?.width - button?.width).toBeCloseTo(62, 0);
        }
        expect(await columns()).toBe(
          mode === "drawer" ? 2 : width === 390 ? 2 : width === 834 ? 3 : 4,
        );

        const gridSwitch = dialog.getByRole("button", {
          name: "wishlist.grid",
          exact: true,
        });
        const listSwitch = dialog.getByRole("button", {
          name: "wishlist.list",
          exact: true,
        });
        await expect(gridSwitch).toHaveAttribute("aria-pressed", "true");
        await expect(gridSwitch).toHaveCSS("width", "50px");
        await expect(listSwitch).toHaveCSS("width", "50px");
        const select = dialog.getByRole("button", {
          name: "wishlist.select",
          exact: true,
        });
        await expect(select).toHaveCSS("height", "54px");
        await expect(gridSwitch).toHaveCSS("height", "54px");
        await expect(listSwitch).toHaveCSS("height", "54px");
        const heading = dialog.getByRole("heading", {
          name: "My Wishlist",
          exact: true,
        });
        const summary = await heading.locator("../..").boundingBox();
        const titleBox = await heading.boundingBox();
        const countBox = await heading
          .locator("../..")
          .getByText("(wishlist.itemCount)", { exact: true })
          .boundingBox();
        assert.ok(titleBox && countBox);
        expect(countBox.y - titleBox.y - titleBox.height).toBeCloseTo(2);
        const iconGap = await heading
          .locator("../..")
          .getByText("(wishlist.itemCount)", { exact: true })
          .evaluate((count) => {
            const icon = count.nextElementSibling?.querySelector("svg");
            return (
              icon &&
              icon.getBoundingClientRect().left -
                count.getBoundingClientRect().right
            );
          });
        expect(iconGap).toBe(16);
        await expect(select).toHaveCSS("font-weight", "400");
        const selectBox = await select.boundingBox();
        assert.ok(summary && selectBox);
        if (selectBox.y < summary.y + summary.height) {
          expect(
            Math.abs(
              summary.y +
                summary.height / 2 -
                selectBox.y -
                selectBox.height / 2,
            ),
          ).toBeLessThan(1);
        } else {
          expect(summary.y + summary.height).toBeLessThan(selectBox.y);
        }
        await expect(gridSwitch.locator("span > span")).toHaveCount(9);
        await expect(listSwitch.locator("span > span")).toHaveCount(3);
        await expect(listSwitch).toHaveCSS("border-inline-start-width", "0px");

        await listSwitch.click();
        await expect(listSwitch).toHaveAttribute("aria-pressed", "true");
        await expect(gridSwitch).toHaveCSS("border-inline-end-width", "0px");
        expect(await columns()).toBe(1);
        const firstThumbnail = grid.locator("li > div").first();
        const thumbnail = await firstThumbnail.boundingBox();
        expect(thumbnail?.width).toBe(
          mode === "popup" && width > 390 ? 168 : 142,
        );
        if (mode === "popup") {
          const move = dialog
            .getByRole("button", { name: "Move", exact: true })
            .first();
          await expect(move).toHaveCSS(
            "width",
            { 390: "104px", 834: "138px", 1440: "138px" }[width],
          );
          await expect(move).toHaveCSS("height", "54px");
          await expect(move).toHaveCSS("gap", "8px");
          await expect(move).toHaveCSS("font-family", /DM Sans/);
          await expect(move).toHaveCSS("font-size", "14px");
          await expect(move).toHaveCSS("font-weight", "600");
          await expect(move).toHaveCSS("line-height", "14px");
          await expect(move).toHaveCSS("letter-spacing", "0.28px");
          await expect(move.locator("svg")).toHaveCSS("width", "14px");
        }

        await dialog
          .getByRole("button", { name: "wishlist.select", exact: true })
          .click();
        for (const name of ["actions.cancel", selectAllLabel]) {
          const action = dialog.getByRole("button", { name, exact: true });
          await expect(action).toHaveCSS("font-size", "14px");
          await expect(action).toHaveCSS("font-weight", "400");
          await expect(action).toHaveCSS("line-height", "14px");
          await expect(action).toHaveCSS("letter-spacing", "0.28px");
          await expect(action).toHaveCSS("text-decoration-skip-ink", "none");
          await expect(action).toHaveCSS(
            "text-underline-position",
            "from-font",
          );
        }
        const toggle = dialog
          .getByRole("button", { name: "wishlist.selectItem" })
          .first();
        await expect(toggle).toHaveAttribute("aria-pressed", "false");
        await toggle.click();
        await expect(toggle).toHaveAttribute("aria-pressed", "true");
        await dialog
          .getByRole("button", { name: selectAllLabel, exact: true })
          .click();
        await expect(
          dialog.getByRole("button", {
            name: "wishlist.selectItem",
            pressed: true,
          }),
        ).toHaveCount(visibleItems);

        const wishlistTab = dialog.getByRole("link", { name: /My Wishlist/ });
        const savedTab = dialog.getByRole("link", {
          name: /wishlist.savedForLater/,
        });
        await expect(wishlistTab).toHaveCSS("height", "54px");
        await expect(savedTab).toHaveCSS("height", "54px");
        await savedTab.click();
        await expect(wishlistTab).toHaveCSS("height", "54px");
        await expect(savedTab).toHaveCSS("height", "54px");
        await expect(
          dialog.getByRole("heading", { name: "wishlist.savedEmpty" }),
        ).toBeVisible();
        await expect(page).toHaveURL("about:blank");
        await dialog.getByRole("link", { name: /My Wishlist/ }).click();
        await expect(
          dialog.getByText("Chair 1", { exact: true }),
        ).toBeVisible();

        const visit = dialog.getByRole("link", {
          name: (mode === "popup" ? width !== 390 : width === 834)
            ? "Visit Wishlist Page"
            : "Visit Wishlist",
          exact: true,
        });
        await expect(visit).toHaveAttribute("href", "/wishlist");
        const addAll = dialog.getByRole("button", {
          name: "Add all to bag",
        });
        await expect(visit).toBeInViewport();
        await expect(addAll).toBeInViewport();
        await expect(visit).toHaveCSS("font-family", /DM Sans/);
        await expect(visit).toHaveCSS("font-size", "14px");
        await expect(visit).toHaveCSS("font-weight", "600");
        await expect(visit).toHaveCSS("line-height", "22.4px");
        await expect(visit).toHaveCSS("letter-spacing", "0.14px");
        await expect(visit).toHaveCSS("text-decoration-line", "underline");
        await expect(visit).toHaveCSS("text-decoration-skip-ink", "none");
        await expect(visit).toHaveCSS("text-underline-position", "from-font");
        await dialog
          .getByText(`Chair ${visibleItems}`, { exact: true })
          .scrollIntoViewIfNeeded();
        await expect(visit).toBeInViewport();
        await expect(addAll).toBeInViewport();
        await expect(
          dialog.getByRole("navigation", { name: "wishlist.lists" }),
        ).toBeInViewport();

        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist tabs stay accessible by drag and keyboard without a scrollbar", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["page", "popup", "drawer"]) {
      for (const width of [390, 834, 1440]) {
        const page = await browser.newPage({
          viewport: { width, height: 900 },
        });
        await page.setContent(`<style>${css}</style><div id="root"></div>`);
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate((mode) => {
          const extraLists = Array.from({ length: 8 }, (_, index) => ({
            id: `list-${index}`,
            name: `Favorite furniture collection ${index}`,
            role: "owner",
          }));
          if (mode === "page") {
            window.renderWishlist({}, { extraLists });
          } else {
            window.renderOverlay(mode, { extraLists });
          }
        }, mode);
        if (mode !== "page") {
          await page.getByRole("button", { name: "Open wishlist" }).click();
        }
        const tabs = page.getByRole("navigation", { name: "wishlist.lists" });
        await expect(tabs).toBeVisible();
        await expect(tabs).toHaveCSS("flex-wrap", "nowrap");
        await expect(tabs).toHaveCSS("overflow-x", "auto");
        await expect(tabs).toHaveCSS("scrollbar-width", "none");
        if (width === 1440) {
          if (mode === "drawer") {
            const surface = page
              .getByRole("dialog")
              .locator(":scope > div")
              .first();
            await expect(surface).toHaveCSS("transform", "none");
          }
          const scroll = () => tabs.evaluate((node) => node.scrollLeft);
          const firstTab = tabs.getByRole("link").first();
          await firstTab.hover();
          const rail = await tabs.boundingBox();
          const first = await firstTab.boundingBox();
          assert.ok(rail && first);
          expect(
            await tabs.evaluate((node) => node.scrollWidth > node.clientWidth),
          ).toBe(true);
          const startX = Math.min(
            first.x + first.width - 8,
            rail.x + rail.width - 8,
          );
          const endX = rail.x + 6;
          const y = first.y + first.height / 2;
          const initialUrl = page.url();
          const beforeDrag = await scroll();
          await page.mouse.move(startX, y);
          expect(
            await firstTab.evaluate(
              (node, point) =>
                node.contains(document.elementFromPoint(point.x, point.y)),
              { x: startX, y },
            ),
          ).toBe(true);
          await page.mouse.down();
          await page.mouse.move(endX, y, { steps: 8 });
          await page.mouse.up();
          await expect.poll(scroll).toBeGreaterThan(beforeDrag);
          await expect(firstTab).toHaveAttribute("aria-current", "page");
          expect(page.url()).toBe(initialUrl);
          await expect(tabs).toHaveCSS("scrollbar-width", "none");

          const beforeFocus = await scroll();
          const last = tabs.getByRole("button", { name: "wishlist.newList" });
          await last.focus();
          await expect(last).toBeFocused();
          await expect.poll(scroll).toBeGreaterThan(beforeFocus);
          await last.press("Enter");
          const newListDialog = page.getByRole("dialog", {
            name: "wishlist.newList",
            exact: true,
          });
          await expect(newListDialog).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(newListDialog).toBeHidden();
        }
        if (mode === "page") {
          const heading = page.getByRole("heading", {
            name: "My Wishlist",
            exact: true,
          });
          const toolbar = heading.locator("../../..");
          const tabBox = await tabs.boundingBox();
          const toolbarBox = await toolbar.boundingBox();
          expect(toolbarBox.y - tabBox.y - tabBox.height).toBeCloseTo(36);
        }
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Load more shows eight List items or four Grid rows on Page and Popup", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["page", "popup"]) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 900 },
      });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate((presentation) => {
        const makeItems = (start, end) =>
          Array.from({ length: end - start }, (_, index) => {
            const id = start + index;
            return {
              productId: `product${id}`,
              variantId: `variant${id}`,
              merchandiseId: `variant${id}`,
              quantity: 1,
              title: `Chair ${id}`,
              handle: `chair-${id}`,
              swatches: [],
            };
          });
        if (presentation === "page") {
          window.renderWishlist(
            { allowLayoutSwitch: true, wishlistLayout: "grid" },
            { items: makeItems(0, 26) },
          );
        } else {
          window.renderOverlay("popup", { nextCursor: "next" });
          window.overlayNextPage = {
            ...window.overlayWishlist,
            items: makeItems(18, 26),
            nextCursor: null,
          };
        }
      }, mode);
      if (mode === "popup") {
        await page.getByRole("button", { name: "Open wishlist" }).click();
      }
      const scope = page.getByRole(mode === "popup" ? "dialog" : "region", {
        name: "wishlist.title",
      });
      const cards = scope.locator('li:has(a[href^="/products/"])');
      for (const [width, count] of [
        [390, 8],
        [834, 12],
        [1440, 16],
      ]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(cards).toHaveCount(count);
      }
      await scope
        .getByRole("button", { name: "wishlist.list", exact: true })
        .click();
      await expect(cards).toHaveCount(8);
      const loadMore = scope.getByRole("button", { name: "wishlist.loadMore" });
      await loadMore.click();
      await expect(cards).toHaveCount(16);
      await loadMore.click();
      await expect(cards).toHaveCount(24);
      await loadMore.click();
      await expect(cards).toHaveCount(26);
      await expect(loadMore).toBeHidden();
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Empty and paginated overlays keep Add all visible without attempting a partial add", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["popup", "drawer"]) {
      for (const { width, fixture } of [
        ...[390, 834, 1440].map((viewportWidth) => ({
          width: viewportWidth,
          fixture: { empty: true },
        })),
        { width: 1440, fixture: { nextCursor: "next" } },
      ]) {
        const page = await browser.newPage({
          viewport: { width, height: 900 },
        });
        await page.setContent(`<style>${css}</style><div id="root"></div>`);
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate(
          ({ mode: presentation, fixture: data }) =>
            window.renderOverlay(presentation, data),
          { mode, fixture },
        );
        await page.getByRole("button", { name: "Open wishlist" }).click();
        const dialog = page.getByRole("dialog", { name: "wishlist.title" });
        const addAll = dialog.getByRole("button", {
          name: "Add all to bag",
        });
        await expect(addAll).toBeInViewport();
        await expect(addAll).toBeDisabled();
        if (fixture.empty) {
          await expect(
            dialog
              .getByRole("heading", { name: "wishlist.emptyTitle" })
              .locator(".."),
          ).toHaveCSS("padding-top", "40px");
        }
        if (fixture.nextCursor) {
          await expect(
            dialog.getByRole("button", { name: "wishlist.loadMore" }),
          ).toBeVisible();
          await dialog
            .getByRole("button", { name: "wishlist.listOptions" })
            .first()
            .click();
          await dialog
            .getByRole("menuitem", { name: "Select loaded items", exact: true })
            .click();
          await expect(
            dialog.getByRole("button", {
              name: "Select loaded items",
              exact: true,
            }),
          ).toBeVisible();
          await expect(
            dialog.getByRole("button", {
              name: "wishlist.selectItem",
              pressed: true,
            }),
          ).toHaveCount(mode === "popup" ? 16 : 18);
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("Empty Wishlist uses Aspen recommendation cards with the selected product source", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const product = (name) => ({
      id: name,
      title: name,
      images: { nodes: [{}] },
    });
    const requested = [];
    await page.route("https://wishlist.test/**", (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/products") {
        requested.push(url.searchParams.get("sortKey"));
        return route.fulfill({
          json: { products: [product("Shopify bestseller")] },
        });
      }
      return route.fulfill({
        contentType: "text/html",
        body: `<style>${css}</style><div id="root"></div>`,
      });
    });
    await page.goto("https://wishlist.test/");
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const render = (options) =>
      page.evaluate((data) => window.renderWishlist({}, data), options);
    const recommendations = page.getByRole("heading", {
      name: "cart.shopBestSellers",
    });
    await render({
      empty: true,
      suggestions: [product("Themivo collection item")],
    });
    await expect(recommendations).toBeVisible();
    await expect(page.getByText("Shopify bestseller")).toBeVisible();
    await expect(page.getByText("Themivo collection item")).toHaveCount(0);
    expect(requested).toEqual(["BEST_SELLING"]);

    await render({
      empty: true,
      wishlistAppearance: "themivo",
      suggestions: [product("Themivo collection item")],
    });
    await expect(recommendations).toBeVisible();
    await expect(page.getByText("Themivo collection item")).toHaveAttribute(
      "data-aspen-wishlist",
      "true",
    );
    await expect(page.getByText("Shopify bestseller")).toHaveCount(0);
    expect(requested).toEqual(["BEST_SELLING"]);

    await render({
      empty: true,
      wishlistAppearance: "themivo",
      suggestions: Array.from({ length: 6 }, (_, index) =>
        product(`Configured recommendation ${index + 1}`),
      ),
    });
    await expect(page.getByText(/^Configured recommendation \d$/)).toHaveCount(
      6,
    );
    expect(requested).toEqual(["BEST_SELLING"]);

    await render({ empty: true, wishlistAppearance: "themivo" });
    await expect(recommendations).toHaveCount(0);
    await render({
      empty: true,
      viewingSaved: true,
      wishlistAppearance: "aspen",
    });
    await expect(recommendations).toHaveCount(0);
    await render({ empty: false });
    await expect(recommendations).toHaveCount(0);
    expect(requested).toEqual(["BEST_SELLING"]);

    for (const width of [390, 834]) {
      await page.setViewportSize({ width, height: 900 });
      await render({ empty: true, wishlistAppearance: "aspen" });
      await expect(page.getByText("Shopify bestseller")).toHaveAttribute(
        "data-flush-horizontal-padding",
        "true",
      );
      for (const mode of ["popup", "drawer"]) {
        await page.evaluate(
          (surface) => window.renderOverlay(surface, { empty: true }),
          mode,
        );
        await page.getByRole("button", { name: "Open wishlist" }).click();
        const dialog = page.getByRole("dialog", { name: "wishlist.title" });
        await expect(dialog.getByText("Shopify bestseller")).toHaveAttribute(
          "data-flush-horizontal-padding",
          "true",
        );
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
      }
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist Popup and Drawer center an accessible spinner until initial data loads", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["popup", "drawer"]) {
      for (const width of [390, 834, 1440]) {
        const page = await browser.newPage({
          viewport: { width, height: 900 },
        });
        await page.setContent(`<style>${css}</style><div id="root"></div>`);
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate((mode) => {
          window.holdWishlistLoad = true;
          window.renderOverlay(mode);
        }, mode);
        const trigger = page.getByRole("button", { name: "Open wishlist" });
        await trigger.click();
        const dialog = page.getByRole("dialog", { name: "wishlist.title" });
        const status = dialog.getByRole("status");
        await expect(status).toHaveText("system.loading");
        const spinner = status.locator("svg");
        await expect(spinner).toBeVisible();
        await expect(spinner).toHaveCSS("animation-name", "spin");
        await expect(spinner).toHaveAttribute("aria-hidden", "true");
        const centered = await spinner.evaluate((node) => {
          const bounds = node.getBoundingClientRect();
          const content = node
            .closest("output")
            .parentElement.getBoundingClientRect();
          return (
            Math.abs(
              bounds.x + bounds.width / 2 - content.x - content.width / 2,
            ) < 1 &&
            Math.abs(
              bounds.y + bounds.height / 2 - content.y - content.height / 2,
            ) < 1
          );
        });
        expect(centered).toBe(true);
        const close = dialog.getByRole("button", {
          name: "accessibility.close",
        });
        await close.click();
        await expect(dialog).toHaveCount(0);
        await expect(trigger).toBeFocused();
        await trigger.click();
        await expect(status).toBeVisible();
        await page.evaluate(() => window.resolveWishlistLoad());
        await expect(status).toHaveCount(0);
        await expect(
          dialog.getByText("Chair 1", { exact: true }),
        ).toBeVisible();
        await expect(dialog.locator('[aria-busy="true"]')).toHaveCount(0);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist toolbars follow natural Figma spacing without reserving hidden selection controls", async () => {
  const browser = await chromium.launch();
  try {
    const results = [];
    for (const mode of ["page", "popup", "drawer"])
      for (const width of [390, 834, 1440])
        for (const saved of [false, true]) {
          const page = await browser.newPage({
            viewport: { width, height: 900 },
            reducedMotion: "reduce",
          });
          await page.setContent(
            `<style>${css}:root{--body-base-size:14px}</style><div id="root"></div>`,
          );
          await page.addScriptTag({ content: bundle.outputFiles[0].text });
          await page.evaluate(
            ({ mode, saved }) => {
              const appearance = {
                allowLayoutSwitch: true,
                saveForLater: true,
              };
              if (mode === "page")
                window.renderWishlist(appearance, { viewingSaved: saved });
              else window.renderOverlay(mode, { saved: true, appearance });
            },
            { mode, saved },
          );
          if (mode !== "page") {
            await page.getByRole("button", { name: "Open wishlist" }).click();
            if (saved)
              await page
                .getByRole("link", { name: /wishlist.savedForLater/ })
                .click();
          }
          const surface =
            mode === "page"
              ? page.getByRole("region", { name: "wishlist.title" })
              : page.getByRole("dialog", { name: "wishlist.title" });
          const heading = surface.getByRole("heading", {
            name: saved ? "wishlist.savedForLater" : "My Wishlist",
            exact: true,
          });
          const toolbar = heading.locator("../../..");
          const listSwitch = surface.getByRole("button", {
            name: "wishlist.list",
            exact: true,
          });
          if (saved) await listSwitch.click();
          const list = surface.getByRole("list").first();
          const before = await toolbar.boundingBox();
          const beforeList = await list.boundingBox();
          const expectedGap = mode === "page" && width < 1033 ? 28 : 36;
          expect(beforeList.y - before.y - before.height).toBeCloseTo(
            expectedGap,
          );
          await expect(
            surface.getByRole("heading", {
              name: saved ? "wishlist.savedForLater" : "My Wishlist",
              exact: true,
              includeHidden: true,
            }),
          ).toHaveCount(1);
          const select = surface.getByRole("button", {
            name: "wishlist.select",
            exact: true,
          });
          if (await select.isVisible()) await select.click();
          else {
            await surface
              .getByRole("button", { name: "wishlist.listOptions" })
              .first()
              .click();
            await page
              .getByRole("menuitem", { name: "wishlist.selectMultiple" })
              .click();
          }
          const after = await toolbar.boundingBox();
          const afterList = await list.boundingBox();
          // Extra action rows may increase the toolbar height, but must not
          // introduce another gap or a hidden toolbar beneath the visible one.
          expect(afterList.y - after.y - after.height).toBeCloseTo(expectedGap);
          expect(afterList.y - after.y - (beforeList.y - before.y)).toBeCloseTo(
            after.height - before.height,
          );
          await surface
            .getByRole("button", { name: "actions.cancel", exact: true })
            .click();
          const cancelled = await toolbar.boundingBox();
          const cancelledList = await list.boundingBox();
          expect(cancelled.height).toBeCloseTo(before.height);
          expect(cancelledList.y - cancelled.y).toBeCloseTo(
            beforeList.y - before.y,
          );
          await expect(
            surface.getByRole("button", {
              name: "actions.cancel",
              exact: true,
            }),
          ).toHaveCount(0);
          results.push({
            mode,
            width,
            saved,
            before: before.height,
            after: after.height,
            delta: after.height - before.height,
          });
          await page.close();
        }
    expect(results).toHaveLength(18);
  } finally {
    await browser.close();
  }
});

test("Unavailable wishlist items cannot block adding eligible selections or footer items", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["page", "popup", "drawer"]) {
      for (const saved of [false, true]) {
        const page = await browser.newPage({
          viewport: { width: 1440, height: 900 },
          reducedMotion: "reduce",
        });
        await page.setContent(
          `<style>${css}:root{--color-text-light:#979797;--radius-sm:8px}</style><div id="root"></div>`,
        );
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate(
          ({ mode, saved }) => {
            const items = [
              {
                productId: "eligible",
                variantId: "v1",
                merchandiseId: "v1",
                quantity: 1,
                title: "Eligible",
                handle: "eligible",
                swatches: [],
              },
              {
                productId: "unavailable",
                variantId: "v2",
                merchandiseId: null,
                quantity: 1,
                title: "Unavailable chair",
                handle: "unavailable",
                swatches: [],
              },
              {
                productId: "plan",
                variantId: "v3",
                merchandiseId: null,
                needsSellingPlanSelection: true,
                quantity: 1,
                title: "Subscription chair",
                handle: "plan",
                swatches: [],
              },
            ];
            if (mode === "page")
              window.renderWishlist(
                { allowLayoutSwitch: true, saveForLater: true },
                { items, viewingSaved: saved },
              );
            else {
              window.renderOverlay(mode, { saved: true });
              window.overlayWishlist.items = items;
              window.savedItems = items;
            }
          },
          { mode, saved },
        );
        if (mode !== "page") {
          await page.getByRole("button", { name: "Open wishlist" }).click();
          if (saved)
            await page
              .getByRole("link", { name: /wishlist.savedForLater/ })
              .click();
        }
        const surface =
          mode === "page"
            ? page.getByRole("region", { name: "wishlist.title" })
            : page.getByRole("dialog", { name: "wishlist.title" });
        const unavailableRow = surface
          .getByRole("list")
          .first()
          .getByRole("listitem")
          .filter({
            has: page.getByRole("link", {
              name: "Unavailable chair",
              exact: true,
            }),
          });
        await expect(
          unavailableRow.getByRole("button", {
            name: "Unavailable",
            exact: true,
          }),
        ).toBeDisabled();
        await expect(
          unavailableRow.getByRole("button", { name: "wishlist.listOptions" }),
        ).toBeEnabled();
        await expect(
          unavailableRow
            .locator(":scope > div")
            .nth(1)
            .getByRole("link", { name: "Unavailable chair", exact: true }),
        ).toHaveCSS("color", "rgb(151, 151, 151)");
        await expect(unavailableRow.locator(":scope > div").first()).toHaveCSS(
          "opacity",
          "1",
        );
        if (mode !== "page")
          await expect(
            surface.getByRole("button", {
              name: "Add all to bag",
              exact: true,
            }),
          ).toBeEnabled();
        await surface
          .getByRole("button", { name: "wishlist.select", exact: true })
          .click();
        await surface
          .getByRole("button", { name: "wishlist.selectAll", exact: true })
          .click();
        const checked = surface.getByRole("button", {
          name: "wishlist.selectItem",
          pressed: true,
        });
        await expect(checked).toHaveCount(3);
        for (const checkbox of await checked.all()) {
          await expect(checkbox).toBeEnabled();
        }
        await surface
          .getByRole("button", { name: "wishlist.deleteSelected", exact: true })
          .click();
        expect(
          (await page.evaluate(() => window.wishlistMutation)).fields,
        ).toEqual([
          ["listId", saved ? "saved" : "main"],
          ["intent", "remove-items"],
          ["item", "eligible:v1"],
          ["item", "plan:v3"],
          ["item", "unavailable:v2"],
        ]);
        const add = surface
          .getByRole("button", {
            name: saved ? "wishlist.moveToCart" : "Add to bag",
            exact: true,
          })
          .first();
        await expect(add).toBeEnabled();
        await add.click();
        if (!saved)
          expect(await page.evaluate(() => window.addedLines)).toEqual([
            { merchandiseId: "v1", quantity: 1 },
          ]);
        else
          expect(
            (await page.evaluate(() => window.savedTransfer)).fields.filter(
              ([key]) => key === "productId",
            ),
          ).toEqual([["productId", "eligible"]]);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("All-unavailable wishlists keep bulk purchase disabled while item removal stays usable", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["page", "popup", "drawer"]) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 900 },
      });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate((mode) => {
        const items = [
          {
            productId: "blocked",
            variantId: "v1",
            merchandiseId: null,
            quantity: 1,
            title: "Blocked",
            handle: "blocked",
            swatches: [],
          },
        ];
        if (mode === "page")
          window.renderWishlist({ allowLayoutSwitch: true }, { items });
        else {
          window.renderOverlay(mode);
          window.overlayWishlist.items = items;
        }
      }, mode);
      if (mode !== "page")
        await page.getByRole("button", { name: "Open wishlist" }).click();
      const surface =
        mode === "page"
          ? page.getByRole("region", { name: "wishlist.title" })
          : page.getByRole("dialog", { name: "wishlist.title" });
      if (mode !== "page")
        await expect(
          surface.getByRole("button", { name: "Add all to bag", exact: true }),
        ).toBeDisabled();
      await surface
        .getByRole("button", { name: "wishlist.listOptions" })
        .click();
      await expect(
        page.getByRole("menuitem", {
          name: "wishlist.deleteSelected",
          exact: true,
        }),
      ).toBeEnabled();
      await page
        .getByRole("menuitem", { name: "wishlist.selectMultiple" })
        .click();
      await surface
        .getByRole("button", { name: "wishlist.selectAll", exact: true })
        .click();
      await expect(
        surface.getByRole("button", { name: "wishlist.selectItem" }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(
        surface.getByRole("button", {
          name: "wishlist.deleteSelected",
          exact: true,
        }),
      ).toBeEnabled();
      await expect(
        surface
          .getByRole("button", { name: "Add to bag", exact: true })
          .first(),
      ).toBeDisabled();
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist capacity updates per row, preserves Move/Delete and skips blocked rows in bulk", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["page", "popup", "drawer"]) {
      for (const saved of [false, true]) {
        const page = await browser.newPage({
          viewport: { width: 1440, height: 900 },
          reducedMotion: "reduce",
        });
        page.setDefaultTimeout(4000);
        await page.setContent(
          `<style>${css}:root{--color-text:#343231;--color-text-light:#979797}</style><div id="root"></div>`,
        );
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate(
          ({ mode: presentation, saved: viewingSaved }) => {
            const items = [0, 1, 2].map((i) => ({
              productId: `product${i}`,
              variantId: `variant${i}`,
              merchandiseId: i === 2 ? "variant1" : `variant${i}`,
              inventory:
                i === 0
                  ? null
                  : {
                      quantityAvailable: viewingSaved ? 2 : 1,
                      currentlyNotInStock: false,
                      quantityRule: {
                        minimum: 1,
                        maximum: viewingSaved ? 2 : 1,
                        increment: 1,
                      },
                    },
              quantity: viewingSaved ? 2 : 1,
              title: `Chair ${i + 1}`,
              price: { amount: "35.00", currencyCode: "USD" },
              compareAtPrice: { amount: "60.00", currencyCode: "USD" },
              handle: `chair-${i + 1}`,
              swatches: [],
            }));
            const lists = [
              { id: "another", name: "Another list", role: "owner" },
            ];
            if (presentation === "page") {
              window.renderWishlist(
                { saveForLater: true },
                { items, viewingSaved, extraLists: lists },
              );
            } else {
              window.renderOverlay(presentation, {
                saved: true,
                extraLists: lists,
              });
              window.overlayWishlist.items = items;
              window.savedItems = items;
            }
            window.setCartAtLimit(true);
          },
          { mode, saved },
        );
        if (mode !== "page") {
          await page.getByRole("button", { name: "Open wishlist" }).click();
          if (saved) {
            await page
              .getByRole("link", { name: /wishlist.savedForLater/ })
              .click();
          }
        }
        const row = page.getByRole("listitem").filter({
          has: page.getByRole("link", { name: "Chair 1", exact: true }),
        });
        const button = row.getByRole("button", {
          name: "Unavailable",
          exact: true,
        });
        await expect(button).toBeDisabled();
        const details = row.locator(":scope > div").nth(1);
        const title = details.getByRole("link", { name: "Chair 1" });
        for (const label of [
          title,
          details.getByText("35.00"),
          details.getByText("60.00"),
        ]) {
          await expect(label).toHaveCSS("color", "rgb(151, 151, 151)");
        }
        await page.evaluate(() => window.setCartAtLimit(false));
        await expect(
          row.getByRole("button", { name: "Add to bag", exact: true }),
        ).toBeEnabled();
        await expect(title).toHaveCSS("color", "rgb(52, 50, 49)");
        await page.evaluate(() => window.setCartAtLimit(true));
        await expect(button).toBeDisabled();
        await row.getByRole("button", { name: "wishlist.listOptions" }).click();
        await page
          .getByRole("menuitem", { name: "wishlist.moveTo", exact: true })
          .press("ArrowRight");
        await page
          .getByRole("menuitem", { name: /Another list/ })
          .press("Enter");
        expect(
          (await page.evaluate(() => window.wishlistMutation)).fields,
        ).toContainEqual(["item", "product0:variant0"]);
        await row.getByRole("button", { name: "wishlist.listOptions" }).click();
        await page
          .getByRole("menuitem", {
            name: "wishlist.deleteSelected",
            exact: true,
          })
          .click();
        if (saved) {
          expect(
            (await page.evaluate(() => window.savedTransfer)).fields,
          ).toContainEqual(["intent", "discard"]);
        } else {
          expect(
            (await page.evaluate(() => window.wishlistMutation)).fields,
          ).toContainEqual(["intent", "remove-items"]);
        }
        if (mode === "page") {
          await page
            .getByRole("button", { name: "wishlist.select", exact: true })
            .click();
          await page
            .getByRole("button", { name: "wishlist.selectAll", exact: true })
            .click();
          const checkbox = row.getByRole("button", {
            name: "wishlist.selectItem",
          });
          await expect(checkbox).toBeEnabled();
          await expect(checkbox).toHaveAttribute("aria-pressed", "true");
          await page
            .getByRole("button", {
              name: saved ? "wishlist.moveToCart" : "Add to bag",
              exact: true,
            })
            .first()
            .click();
        } else {
          await page
            .getByRole("button", { name: "Add all to bag", exact: true })
            .click();
        }
        if (saved) {
          const { fields } = await page.evaluate(() => window.savedTransfer);
          expect(fields.filter(([name]) => name === "productId")).toEqual([
            ["productId", "product1"],
          ]);
        } else {
          expect(await page.evaluate(() => window.addedLines)).toEqual([
            { merchandiseId: "variant1", quantity: 1 },
          ]);
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist skips rows below the minimum or off the quantity increment", async () => {
  const browser = await chromium.launch();
  try {
    for (const saved of [false, true]) {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        reducedMotion: "reduce",
      });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate((viewingSaved) => {
        const items = [0, 1, 2].map((i) => ({
          productId: `product${i}`,
          variantId: `variant${i}`,
          merchandiseId: `variant${i}`,
          quantity: viewingSaved && i === 1 ? 3 : 1,
          inventory: {
            quantityAvailable: 10,
            currentlyNotInStock: false,
            quantityRule: {
              minimum: i === 0 ? 2 : 1,
              increment: i === 1 ? 2 : 1,
              maximum: 10,
            },
          },
          title: `Chair ${i + 1}`,
          handle: `chair-${i + 1}`,
          swatches: [],
        }));
        window.renderOverlay("drawer", { saved: true });
        window.overlayWishlist.items = items;
        window.savedItems = items;
      }, saved);
      await page.getByRole("button", { name: "Open wishlist" }).click();
      if (saved) {
        await page
          .getByRole("link", { name: /wishlist.savedForLater/ })
          .click();
      }
      const rows = page.getByRole("listitem");
      await expect(rows.first()).toContainText("Chair 3");
      for (const title of ["Chair 1", "Chair 2"]) {
        const row = rows.filter({ hasText: title });
        await expect(
          row.getByRole("button", { name: "Unavailable", exact: true }),
        ).toBeDisabled();
        await expect(
          row.getByRole("button", { name: "wishlist.listOptions" }),
        ).toBeEnabled();
      }
      await page
        .getByRole("button", { name: "Add all to bag", exact: true })
        .click();
      if (saved) {
        const { fields } = await page.evaluate(() => window.savedTransfer);
        expect(fields.filter(([name]) => name === "productId")).toEqual([
          ["productId", "product2"],
        ]);
      } else {
        expect(await page.evaluate(() => window.addedLines)).toEqual([
          { merchandiseId: "variant2", quantity: 1 },
        ]);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist groups unavailable rows with new transitions first and freezes order while selecting", async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["page", "popup", "drawer"]) {
      for (const saved of [false, true]) {
        const page = await browser.newPage({
          viewport: { width: 1440, height: 900 },
          reducedMotion: "reduce",
        });
        await page.setContent(`<style>${css}</style><div id="root"></div>`);
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate(
          ({ presentation, viewingSaved }) => {
            const items = [
              { title: "Old unavailable X", merchandiseId: null },
              { title: "Available A", merchandiseId: "variant0" },
              { title: "Available B", merchandiseId: "variant1" },
              { title: "Old unavailable Y", merchandiseId: null },
            ].map((item, i) => ({
              ...item,
              productId: `group-product${i}`,
              variantId: `group-variant${i}`,
              quantity: 1,
              inventory: {
                quantityAvailable: 1,
                currentlyNotInStock: false,
                quantityRule: { minimum: 1, maximum: 1, increment: 1 },
              },
              handle: `group-item${i}`,
              swatches: [],
            }));
            if (presentation === "page") {
              window.renderWishlist(
                { saveForLater: true },
                { items, viewingSaved },
              );
            } else {
              window.renderOverlay(presentation, { saved: true });
              window.overlayWishlist.items = items;
              window.savedItems = items;
            }
          },
          { presentation: mode, viewingSaved: saved },
        );
        const overlay = mode !== "page";
        const open = async () => {
          await page.getByRole("button", { name: "Open wishlist" }).click();
          if (saved) {
            await page
              .getByRole("link", { name: /wishlist.savedForLater/ })
              .click();
          }
        };
        if (overlay) {
          await open();
        }
        const surface = overlay
          ? page.getByRole("dialog", { name: "wishlist.title" })
          : page.getByRole("region", { name: "wishlist.title" });
        const titles = surface
          .getByRole("list")
          .first()
          .locator("li > div:nth-child(2) > a");
        const original = [
          "Available A",
          "Available B",
          "Old unavailable X",
          "Old unavailable Y",
        ];
        const reordered = [
          "Available B",
          "Available A",
          "Old unavailable X",
          "Old unavailable Y",
        ];
        await expect(titles).toHaveText(original);
        const token = await page.evaluate(() =>
          window.stageWishlistAdd("variant0"),
        );
        expect(token).toBeTruthy();
        await expect(titles).toHaveText(reordered);
        await page.evaluate(
          (pending) => window.clearWishlistAdd(pending),
          token,
        );
        await expect(titles).toHaveText(original);
        await page.evaluate(() => window.setCartAtLimit(true));
        await expect(titles).toHaveText(reordered);
        await page.evaluate(() => window.setCartAtLimit(false));
        await expect(titles).toHaveText(original);
        await surface
          .getByRole("button", { name: "wishlist.select", exact: true })
          .click();
        const firstRow = surface
          .getByRole("list")
          .first()
          .getByRole("listitem")
          .first();
        const checkbox = firstRow.getByRole("button", {
          name: "wishlist.selectItem",
        });
        await checkbox.click();
        await page.evaluate(() => window.setCartAtLimit(true));
        await expect(
          firstRow.getByRole("button", { name: "Unavailable", exact: true }),
        ).toBeDisabled();
        await expect(checkbox).toHaveAttribute("aria-pressed", "true");
        await expect(titles).toHaveText(original);
        await surface
          .getByRole("button", { name: "actions.cancel", exact: true })
          .click();
        await expect(titles).toHaveText(reordered);
        await page.evaluate(() =>
          window.setCartAtLimit(true, ["variant0", "variant1"]),
        );
        await expect(titles).toHaveText(reordered);
        await page.evaluate(() => window.setCartAtLimit(true));
        await expect(titles).toHaveText(reordered);
        if (overlay) {
          await page.evaluate(() => window.setCartAtLimit(false));
          await expect(titles).toHaveText(original);
          await page.keyboard.press("Escape");
          await expect(surface).toBeHidden();
          await page.evaluate(() => window.setCartAtLimit(true));
          await open();
          await expect(titles).toHaveText(reordered);
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("Wishlist preserves selected items when the same list refreshes", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() => {
      window.refreshWishlist = (titles) =>
        window.renderWishlist(
          {},
          {
            items: titles.map((title) => ({
              productId: title,
              variantId: title,
              merchandiseId: title,
              quantity: 1,
              title,
              handle: title,
              swatches: [],
            })),
          },
        );
      window.refreshWishlist(["Chair", "Desk"]);
    });
    await page
      .getByRole("button", { name: "wishlist.select", exact: true })
      .click();
    const row = (title) =>
      page.getByRole("listitem").filter({ hasText: title });
    const chairTick = row("Chair").getByRole("button", {
      name: "wishlist.selectItem",
    });
    const deskTick = row("Desk").getByRole("button", {
      name: "wishlist.selectItem",
    });
    await chairTick.click();
    await deskTick.click();

    await page.evaluate(() => window.refreshWishlist(["Chair", "Lamp"]));
    await expect(row("Lamp")).toBeVisible();
    await expect(chairTick).toHaveAttribute("aria-pressed", "true");
    await expect(row("Desk")).toHaveCount(0);

    await page.evaluate(() =>
      window.refreshWishlist(["Chair", "Lamp", "Desk"]),
    );
    await expect(deskTick).toHaveAttribute("aria-pressed", "false");
    await expect(chairTick).toHaveAttribute("aria-pressed", "true");
  } finally {
    await browser.close();
  }
});
