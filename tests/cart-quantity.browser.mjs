import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { build } from "esbuild";
import { DESKTOP_MIN_PX, TABLET_MAX_PX } from "./responsive-test-widths.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: {
    contents: `
      import React from "react";
      import {createRoot} from "react-dom/client";
      import {CartLineItem, CartLineDiscountBadges} from "./app/components/cart/cart-line-item";
      import {CartLineQuantityAdjust} from "./app/components/cart/cart-line-qty-adjust";
      const root = createRoot(document.getElementById("root"));
      window.updates=[];
      window.renderBadges=()=>root.render(<CartLineDiscountBadges line={{discountAllocations:[{code:"Welcome",discountedAmount:{amount:"10.00",currencyCode:"USD"}},{title:"Summer sale",discountedAmount:{amount:"5.00",currencyCode:"USD"}},{discountedAmount:{amount:"2.00",currencyCode:"USD"}}]}} discountCodes={[{code:"Welcome",applicable:true},{code:"Another",applicable:true},{code:"Fallback",applicable:true}]}/>);
      window.renderQuantity=(quantity=2,layout="drawer",id="line-1",pending=false,amount="49.00",fullItem=false)=>{
        window.currentQuantity=quantity;
        window.currentLayout=layout;
        window.currentAmount=amount;
        window.fullItem=fullItem;
        const line={id,quantity,isOptimistic:pending,discountAllocations:[],cost:{amountPerQuantity:{amount,currencyCode:"USD"},totalAmount:{amount,currencyCode:"USD"}},merchandise:{title:"Color",selectedOptions:[{name:"Color",value:"Cream"}],product:{handle:"chair",title:window.productTitle || "Product title"}}};
        line.merchandise.image={url:"fixture",width:140,height:140};
        line.sellingPlanAllocation={sellingPlan:{name:"Deliver every 4 weeks",options:[]}};
        root.render(layout==="drawer" || fullItem ? <ul className="grid gap-6" style={{width:layout==="drawer"?"min(calc(100vw - var(--page-padding)),430px)":"min(calc(100vw - 40px),740px)",padding:layout==="drawer"?20:0}}><CartLineItem line={line} layout={layout} discountCodes={[]}/></ul> : <CartLineQuantityAdjust line={line}/>);
      };
    `,
    loader: "tsx",
    resolveDir: root,
  },
  bundle: true,
  write: false,
  format: "iife",
  define: { "import.meta.env.DEV": "false" },
  jsx: "automatic",
  alias: { "~": `${root}app` },
  plugins: [
    {
      name: "cart-quantity-fixture",
      setup(builder) {
        builder.onResolve(
          {
            filter:
              /^~\/components\/(money|shopify-image)$|^@shopify\/hydrogen$|^@weaverse\/hydrogen(?:\/react-router)?$|^~\/components\/(image|link)$|^~\/utils\/image$|^\.\/(store|cart-saved-for-later)$|^\.\.\/layout\/cart-drawer$/,
          },
          ({ path }) => ({ path, namespace: "fixture" }),
        );
        builder.onLoad({ filter: /.*/, namespace: "fixture" }, ({ path }) => ({
          contents:
            path === "@weaverse/hydrogen/react-router"
              ? `export const useTranslation=()=>({t:(key,vars)=>key==="product.quantityValue"?"Quantity, "+vars.quantity:key==="subscription.week_other"?"Deliver every "+vars.count+" weeks":key});`
              : `import React from "react";
          export const Money=({data,as:Tag="span",className})=><Tag className={className}>{data.amount}</Tag>;
          export const Image=({className})=><div className={className}><img alt="Product fixture" style={{width:"100%",height:"100%",objectFit:"cover"}} src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Crect width='140' height='140' fill='gray'/%3E%3C/svg%3E"/></div>;
          export const Link=({children,...props})=><a {...props}>{children}</a>;
          export const SaveCartLineForLater=()=>null;
          export const useSavedCartTransferPending=()=>false;
          export const SubscriptionLineItem=()=>null;
          export const calculateAspectRatio=()=>"1/1";
          export const toggleCartDrawer=()=>{};
          export const canAdjustLineQuantity=(_,id,direction)=>!id.startsWith("optimistic-") && (direction !== 1 || window.currentQuantity < (window.quantityLimit ?? Infinity));
          export const useCartStore=(selector)=>selector({pendingLineRemovals:new Set(),pendingLineUpdates:new Map()});
          useCartStore.getState=()=>({adjustLineQuantity:(id,direction)=>{const quantity=window.currentQuantity+direction;window.updates.push({id,quantity});window.renderQuantity(quantity,window.currentLayout,id,true,window.currentAmount,window.fullItem);}});
        `,
          loader: "tsx",
          resolveDir: root,
        }));
      },
    },
  ],
});
const stylesheet = await compile(
  await readFile(`${root}app/styles/app.css`, "utf8"),
  { base: `${root}app/styles`, onDependency: () => undefined },
);
const css = stylesheet.build(
  new Scanner({
    sources: [{ base: `${root}app`, pattern: "**/*.{ts,tsx}", negated: false }],
  }).scan(),
);

test("Cart quantity limit buttons use disabled text color without dimming the value", async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 834, 1440]) {
      for (const layout of ["drawer", "page"]) {
        const page = await browser.newPage({
          viewport: { width, height: 800 },
        });
        await page.setContent(
          `<style>${css}:root{--color-text:#343231;--color-text-light:#979797;--page-padding:20px}</style><div id="root"></div>`,
        );
        await page.addScriptTag({ content: bundle.outputFiles[0].text });
        await page.evaluate((surface) => {
          window.quantityLimit = 2;
          window.renderQuantity(1, surface);
        }, layout);
        const minus = page.getByRole("button", {
          name: "product.decreaseQuantity",
          exact: true,
        });
        const plus = page.getByRole("button", {
          name: "product.increaseQuantity",
          exact: true,
        });
        await expect(minus).toBeDisabled();
        await expect(minus).toHaveCSS("color", "rgb(151, 151, 151)");
        await expect(plus).toHaveCSS("color", "rgb(52, 50, 49)");
        await plus.click();
        await expect(plus).toBeDisabled();
        await expect(plus).toHaveCSS("color", "rgb(151, 151, 151)");
        await expect(minus).toBeEnabled();
        await expect(minus).toHaveCSS("color", "rgb(52, 50, 49)");
        await expect(page.locator("output")).toHaveCSS(
          "color",
          "rgb(52, 50, 49)",
        );
        await expect(page.locator("output")).toHaveText("2");
        await minus.click();
        await expect(minus).toBeDisabled();
        await expect(plus).toBeEnabled();
        await expect(plus).toHaveCSS("color", "rgb(52, 50, 49)");
        await expect(page.locator("output")).toHaveText("1");
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("Cart item discount labels are uppercase without changing automatic titles or amounts", async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [375, 768, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.setContent(`<style>${css}</style><div id="root"></div>`);
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate(() => window.renderBadges());
      await expect(page.getByText("Welcome", { exact: true })).toHaveCSS(
        "text-transform",
        "uppercase",
      );
      await expect(page.getByText("Fallback", { exact: true })).toHaveCSS(
        "text-transform",
        "uppercase",
      );
      await expect(page.getByText("Summer sale", { exact: true })).toHaveCSS(
        "text-transform",
        "none",
      );
      for (const amount of ["10.00", "5.00", "2.00"]) {
        await expect(page.getByText(amount, { exact: true })).toHaveCSS(
          "text-transform",
          "none",
        );
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Cart page quantity matches Figma on mobile, tablet and desktop while preserving mutations", async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [
      320,
      430,
      767,
      768,
      TABLET_MAX_PX,
      DESKTOP_MIN_PX,
      1440,
    ]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.setContent(
        `<!doctype html><style>${css}:root{--body-base-size:14px;--radius-sm:8px;--radius-md:12px;--color-background-subtle:#ededed;--color-text:#343231}</style><div id="root"></div>`,
      );
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate(() =>
        window.renderQuantity(2, "page", "line-1", false, "49.00", true),
      );
      const increase = page.getByRole("button", {
        name: "product.increaseQuantity",
        exact: true,
      });
      const decrease = page.getByRole("button", {
        name: "product.decreaseQuantity",
        exact: true,
      });
      await expect(
        page.getByText("product.itemPrice:", { exact: false }),
      ).toHaveCount(0);
      await expect(page.getByText("49.00", { exact: true })).toHaveCount(1);
      const card = page.locator("li");
      await expect(card).toHaveCSS("border-radius", "12px");
      await expect(card).toHaveCSS("overflow-x", "hidden");
      await expect(card).toHaveCSS("overflow-y", "hidden");
      await expect(page.getByRole("combobox")).toHaveCount(0);
      const group = page.getByRole("group", {
        name: "Quantity, 2",
        exact: true,
      });
      await expect(group).toBeVisible();
      const geometry = await group.boundingBox();
      assert.equal(geometry.width, 120);
      assert.equal(geometry.height, 30);
      const rowLeft = await group.evaluate(
        (element) => element.parentElement.getBoundingClientRect().left,
      );
      assert.ok(
        Math.abs(geometry.x - rowLeft) < 1,
        "Cart page quantity must start at the left edge of the pricing row at every breakpoint",
      );
      await expect(group).toHaveCSS("border-radius", "8px");
      await expect(group).toHaveCSS("background-color", "rgb(237, 237, 237)");
      for (const button of [decrease, increase]) {
        assert.equal((await button.boundingBox()).width, 32);
        await expect(button).toHaveCSS("padding-top", "8px");
        await expect(button).toHaveCSS("padding-bottom", "8px");
        await expect(button).toHaveCSS("padding-left", "0px");
        await expect(button).toHaveCSS("padding-right", "0px");
      }
      const output = group.locator("output");
      await expect(output).toHaveCSS("width", "54px");
      await expect(output).toHaveCSS("border-left-width", "0px");
      for (const element of [
        decrease.locator("span"),
        output,
        increase.locator("span"),
      ]) {
        await expect(element).toHaveCSS("font-family", /DM Sans/);
        await expect(element).toHaveCSS("font-size", "14px");
        await expect(element).toHaveCSS("font-weight", "600");
        await expect(element).toHaveCSS("line-height", "14px");
        await expect(element).toHaveCSS("letter-spacing", "0.28px");
        await expect(element).toHaveCSS("color", "rgb(52, 50, 49)");
      }
      const dividers = group.locator(":scope > span[aria-hidden='true']");
      await expect(dividers).toHaveCount(2);
      for (const divider of await dividers.all()) {
        await expect(divider).toHaveCSS("width", "1px");
        await expect(divider).toHaveCSS("height", "30px");
        const paint = await divider.evaluate((element) => {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 1;
          const context = canvas.getContext("2d");
          context.fillStyle = getComputedStyle(element).backgroundColor;
          context.fillRect(0, 0, 1, 1);
          return Array.from(context.getImageData(0, 0, 1, 1).data);
        });
        assert.deepEqual(paint, [255, 255, 255, 51]);
      }
      if (width < DESKTOP_MIN_PX) {
        await expect(
          page.getByText("product.itemPrice:", { exact: false }),
        ).toBeHidden();
      }
      const price = page
        .getByText("49.00", { exact: true })
        .filter({ visible: true })
        .last();
      await expect(price).toHaveCSS("font-weight", "600");
      await page.evaluate(() =>
        document.documentElement.style.setProperty(
          "--body-base-line-height",
          "2",
        ),
      );
      if (width < DESKTOP_MIN_PX) {
        await expect(price).toHaveCSS("line-height", "28px");
      }
      await expect(output).toHaveCSS("line-height", "14px");
      await page.evaluate(() =>
        document.documentElement.style.setProperty(
          "--body-base-line-height",
          "1.6",
        ),
      );
      const priceBounds = await price.boundingBox();
      assert.ok(priceBounds.x >= geometry.x + geometry.width);
      assert.ok(
        Math.abs(
          priceBounds.y +
            priceBounds.height / 2 -
            geometry.y -
            geometry.height / 2,
        ) < 1,
      );
      await increase.click();
      await expect(
        page.getByRole("group", { name: "Quantity, 3", exact: true }),
      ).toBeVisible();
      await decrease.click();
      await expect(group).toBeVisible();
      assert.deepEqual(await page.evaluate(() => window.updates), [
        { id: "line-1", quantity: 3 },
        { id: "line-1", quantity: 2 },
      ]);
      await page.evaluate(() =>
        window.renderQuantity(1, "page", "line-1", false, "49.00", true),
      );
      await expect(decrease).toBeDisabled();
      await expect(decrease).toHaveCSS("opacity", "1");
      await page.evaluate(() =>
        window.renderQuantity(12, "page", "line-1", false, "49.00", true),
      );
      await increase.click();
      await expect(
        page.getByRole("group", { name: "Quantity, 13", exact: true }),
      ).toBeVisible();
      await page.evaluate(() =>
        window.renderQuantity(2, "page", "line-1", false, "49.00", true),
      );
      await expect(group).toBeVisible();
      await page.evaluate(() =>
        window.renderQuantity(2, "page", "optimistic-new", true, "49.00", true),
      );
      await expect(increase).toBeDisabled();
      await expect(decrease).toBeDisabled();
      await page.evaluate(() =>
        window.renderQuantity(2, "page", "line-1", false, "49.00", true),
      );
      await page.evaluate(() =>
        document.documentElement.style.setProperty("--radius-sm", "12px"),
      );
      await expect(group).toHaveCSS("border-radius", "12px");
      await page.evaluate(() =>
        document.documentElement.style.setProperty("--radius-md", "18px"),
      );
      await expect(card).toHaveCSS("border-radius", "18px");
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("Cart drawer uses the Cart page stepper while preserving compact item layout and mutations", async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [
      1440,
      320,
      375,
      393,
      430,
      767,
      768,
      TABLET_MAX_PX,
      DESKTOP_MIN_PX,
    ]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      page.on("pageerror", (error) => {
        throw error;
      });
      await page.setContent(
        `<style>${css}:root{--page-padding:20px;--body-base-size:14px;--radius-sm:8px;--color-background-subtle:#ededed;}</style><div id="root"></div>`,
      );
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.evaluate(() => window.renderQuantity());
      const increase = page.getByRole("button", {
        name: "product.increaseQuantity",
        exact: true,
      });
      const decrease = page.getByRole("button", {
        name: "product.decreaseQuantity",
        exact: true,
      });
      await expect(increase).toBeVisible();
      await expect(decrease).toBeVisible();
      await expect(page.getByRole("combobox")).toHaveCount(0);
      const stepper = page.getByRole("group", {
        name: "Quantity, 2",
        exact: true,
      });
      const style = await stepper.evaluate((el) => {
        const computedStyle = getComputedStyle(el);
        const bounds = el.getBoundingClientRect();
        return {
          width: bounds.width,
          height: bounds.height,
          radius: computedStyle.borderRadius,
          background: computedStyle.backgroundColor,
        };
      });
      assert.equal(style.width, 120);
      assert.equal(style.height, 30);
      assert.equal(style.radius, "8px");
      for (const button of [increase, decrease]) {
        const buttonWidth = (await button.boundingBox()).width;
        assert.equal(buttonWidth, 32);
        assert.equal(
          await button.evaluate((el) => getComputedStyle(el).paddingTop),
          "8px",
        );
      }
      await expect(stepper.locator("output")).toHaveCSS("width", "54px");
      const remove = page.getByRole("button", { name: "cart.removeItem" });
      const stepperBounds = await stepper.boundingBox();
      const rowBounds = await stepper.evaluate((el) => {
        const bounds = el.parentElement.getBoundingClientRect();
        return { y: bounds.y, height: bounds.height };
      });
      const removeBounds = await remove.boundingBox();
      assert.ok(
        Math.abs(
          removeBounds.y -
            rowBounds.y -
            rowBounds.height -
            (width < 768 ? 8 : 16),
        ) < 0.1,
        JSON.stringify({ width, rowBounds, removeBounds }),
      );
      const priceBounds = await page
        .getByText("49.00", { exact: true })
        .boundingBox();
      const sameRow =
        Math.abs(
          priceBounds.y +
            priceBounds.height / 2 -
            stepperBounds.y -
            stepperBounds.height / 2,
        ) < 0.1;
      assert.ok(sameRow);
      await expect(
        page.getByText("Deliver every 4 weeks", { exact: true }),
      ).toBeVisible();
      if (width < 768) {
        const imageBounds = await page
          .getByAltText("Product fixture")
          .boundingBox();
        assert.equal(imageBounds.height, 140);
        assert.equal(
          await page
            .locator("li > div")
            .first()
            .evaluate((el) => getComputedStyle(el).flex),
          "1 0 0px",
        );
        const gaps = await page
          .locator("li > div")
          .nth(1)
          .evaluate((el) => {
            const top = el.children[0];
            const text = top.children[0];
            const title = text.children[0].getBoundingClientRect();
            const variant = text.children[1].getBoundingClientRect();
            const subscription = top.children[1].getBoundingClientRect();
            const row = el.children[1].children[0].getBoundingClientRect();
            return [
              variant.top - title.bottom,
              subscription.top - variant.bottom,
              row.top - subscription.bottom,
            ];
          });
        assert.equal(gaps[0], 4);
        assert.equal(gaps[1], 8);
        assert.ok(gaps[2] >= 8);
        const removeBottom = removeBounds.y + removeBounds.height;
        assert.ok(
          Math.abs(removeBottom - imageBounds.y - imageBounds.height) < 0.1,
        );
      } else if (width <= TABLET_MAX_PX) {
        const thumbnail = await page.locator("li > div").first().boundingBox();
        const expectedWidth = Math.max(100, Math.min(width * 0.3256, 140));
        assert.ok(Math.abs(thumbnail.width - expectedWidth) < 0.1);
      }
      await increase.click();
      await expect(
        page.getByRole("group", { name: "Quantity, 3", exact: true }),
      ).toBeVisible();
      await decrease.click();
      await expect(stepper).toBeVisible();
      assert.deepEqual(await page.evaluate(() => window.updates), [
        { id: "line-1", quantity: 3 },
        { id: "line-1", quantity: 2 },
      ]);
      await page.evaluate(() => window.renderQuantity(1));
      await expect(decrease).toBeDisabled();
      await expect(increase).toBeEnabled();
      await page.evaluate(() => window.renderQuantity(12));
      await expect(
        page.getByRole("group", { name: "Quantity, 12", exact: true }),
      ).toBeVisible();
      // Rejected mutations restore the server-confirmed quantity without local drift.
      await page.evaluate(() => window.renderQuantity(2));
      await expect(stepper).toBeVisible();
      await page.evaluate(() =>
        window.renderQuantity(2, "drawer", "optimistic-new", true),
      );
      await expect(increase).toBeDisabled();
      await expect(decrease).toBeDisabled();
      await page.evaluate(() =>
        window.renderQuantity(2, "drawer", "line-1", false, "123456.78"),
      );
      await expect(increase).toBeVisible();
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
      await page.evaluate(() => {
        window.productTitle =
          "EXTREMELYLONGUNBROKENPRODUCTMODELIDENTIFIER12345";
        window.renderQuantity(2, "drawer", "line-1", false, "123456.78");
      });
      await expect(
        page.getByText("EXTREMELYLONGUNBROKENPRODUCTMODELIDENTIFIER12345", {
          exact: true,
        }),
      ).toBeVisible();
      const longTitleLayout = await page.locator("li").evaluate((element) => ({
        overflow: document.documentElement.scrollWidth > innerWidth,
        thumbnailWidth: element.children[0].getBoundingClientRect().width,
        infoRight: element.children[1].getBoundingClientRect().right,
        right: element.getBoundingClientRect().right,
      }));
      assert.equal(longTitleLayout.overflow, false);
      assert.ok(longTitleLayout.thumbnailWidth > 0);
      assert.ok(longTitleLayout.infoRight <= longTitleLayout.right + 1);
      await page.evaluate(() => {
        window.productTitle = "Product title";
      });
      await page.evaluate(() => window.renderQuantity(2, "page"));
      {
        await expect(page.getByRole("combobox")).toHaveCount(0);
        await expect(increase).toBeVisible();
        await expect(decrease).toBeVisible();
        const pageStyle = await page
          .getByRole("group", { name: "Quantity, 2", exact: true })
          .evaluate((element) => {
            const bounds = element.getBoundingClientRect();
            const computed = getComputedStyle(element);
            return {
              width: bounds.width,
              height: bounds.height,
              radius: computed.borderRadius,
              background: computed.backgroundColor,
            };
          });
        assert.deepEqual(pageStyle, style);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
