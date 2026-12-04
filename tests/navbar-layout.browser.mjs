import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { compile } from "@tailwindcss/node";
import { build } from "esbuild";
import { DESKTOP_MIN_PX } from "./responsive-test-widths.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const headerSource = await readFile(
  `${root}app/components/layout/header.tsx`,
  "utf8",
);
const logoSource = await readFile(`${root}app/components/logo.tsx`, "utf8");
const controls = await Promise.all(
  [
    "layout/cart-drawer.tsx",
    "layout/navbar-count.tsx",
    "wishlist/themivo-wishlist-entry.tsx",
    "wishlist/wishlist-position.ts",
    "animate-drawer.tsx",
    "cart/drawer-frame.ts",
  ].map((path) => readFile(`${root}app/components/${path}`, "utf8")),
);
const stylesheet = await compile(
  await readFile(`${root}app/styles/app.css`, "utf8"),
  {
    base: `${root}app/styles`,
    onDependency: () => undefined,
  },
);
const css = stylesheet.build(
  [
    ...[headerSource, logoSource, ...controls]
      .join("\n")
      .matchAll(/"([^"\n]+)"/g),
  ].flatMap((match) => match[1].split(/\s+/)),
);
const bundle = await build({
  stdin: {
    contents: `import React from 'react';import {createRoot} from 'react-dom/client';import {Header} from './app/components/layout/header';import {ThemivoWishlistEntry} from './app/components/wishlist/themivo-wishlist-entry';import {GlobalStyle} from './app/weaverse/style';const root=createRoot(document.getElementById('root'));window.renderHeader=settings=>{window.settings=settings;root.render(<><GlobalStyle/><div id="announcement" style={{height:44}}/><Header/>{settings.themivoAppearance?.launcherPosition && <ThemivoWishlistEntry floating/>}</>);};`,
    resolveDir: root,
    loader: "tsx",
  },
  bundle: true,
  write: false,
  format: "iife",
  jsx: "automatic",
  plugins: [
    {
      name: "navbar-fixture",
      setup(builder) {
        builder.onResolve(
          {
            filter:
              /^@weaverse\/hydrogen\/react-router$|^@shopify\/hydrogen$|^react-router$|^react-use\/esm\/useWindowScroll$|^~\/components\/link$|^~\/hooks\/use-shop-menu$|^\.\/cart-drawer$|^\.\/themivo-wishlist-dialog$|^\.\/wishlist-provider$|^~\/hooks\/use-themivo-translation$|^\.\/desktop-menu$|^\.\/mobile-menu$|^\.\/predictive-search\//,
          },
          ({ path }) => ({ path, namespace: "navbar-fixture" }),
        );
        builder.onLoad(
          { filter: /.*/, namespace: "navbar-fixture" },
          ({ path }) => {
            const modules = {
              "@weaverse/hydrogen/react-router": `export const useThemeSettings=()=>window.settings;export const useTranslation=()=>({t:k=>k});`,
              "react-router": `export const useLocation=()=>({pathname:'/'});export const useRouteError=()=>null;export const useRouteLoaderData=()=>({themivoAppearance:window.settings.themivoAppearance});export const Await=({children})=>children(false);`,
              "react-use/esm/useWindowScroll": `export default ()=>({y:0});`,
              "~/hooks/use-shop-menu": `export const useShopMenu=()=>({shopName:'Aspen'});`,
              "~/components/link": `export const Link=({to,prefetch,...props})=><a href={to} {...props}/>;export default Link;`,
              "@shopify/hydrogen": `export const Image=({data,sizes,...props})=><img src={data.url} {...props}/>;`,
              "./cart-drawer": `import {ShoppingBagIcon} from '@phosphor-icons/react'; import * as Dialog from '@radix-ui/react-dialog'; import {AnimatedDrawer} from './app/components/animate-drawer'; import {NavbarCount} from './app/components/layout/navbar-count';
                export function CartDrawer() {
                  const [open, setOpen] = React.useState(false);
                  const trigger = <button aria-label="Open cart" className="relative size-5"><ShoppingBagIcon className="size-5"/><NavbarCount count={window.settings.cartCount??0}/></button>;
                  if (!window.settings.testDrawerLayers) return trigger;
                  return <Dialog.Root open={open} onOpenChange={setOpen}>
                    <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
                    <AnimatedDrawer open={open} flush>
                      <Dialog.Title>Cart</Dialog.Title>
                      <Dialog.Close>Close cart</Dialog.Close>
                      <button style={{position:"absolute",left:20,right:20,bottom:20}} onClick={()=>window.checkoutClicks++}>Checkout</button>
                    </AnimatedDrawer>
                  </Dialog.Root>;
                }`,
              "./themivo-wishlist-dialog": `export const ThemivoWishlistDialog=({label,triggerClassName,children})=><button aria-label={label} className={triggerClassName}>{children}</button>;`,
              "./wishlist-provider": `export const useWishlist=()=>({themivo:window.settings.wishlistCount!=null,count:window.settings.wishlistCount??0});`,
              "~/hooks/use-themivo-translation": `export const useThemivoTranslation=()=>key=>key;`,
              "./desktop-menu": `export const DesktopMenu=()=> <nav aria-label="Desktop menu">Menu</nav>;`,
              "./mobile-menu": `export const MobileMenu=()=> <button aria-label="Open menu" className="size-5"/>;`,
              "./predictive-search/search-mobile": `export const PredictiveSearchButtonMobile=()=> <button aria-label="Open search" className="size-5 navbar:hidden"/>;`,
              "./predictive-search/search-desktop": `export const PredictiveSearchButtonDesktop=()=> <button aria-label="Desktop search" className="hidden size-5 navbar:block"/>;`,
            };
            return {
              contents: `import React from 'react';${modules[path]}`,
              loader: "tsx",
              resolveDir: root,
            };
          },
        );
      },
    },
  ],
});

test("Real Header matches Figma navbar geometry without changing Custom or desktop layouts", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    for (const preset of ["aspen-2026", "custom"]) {
      for (const headerWidth of ["full", "stretch", "fixed"]) {
        await page.evaluate((settings) => window.renderHeader(settings), {
          designSystemPreset: preset,
          headerWidth,
          navHeightMobile: 4,
          navHeightTablet: 5,
          navHeightDesktop: 6,
        });
        for (const [width, height] of [
          [320, 76],
          [430, 76],
          [511, 76],
          [512, 84],
          [768, 84],
          [834, 84],
          [1023, 84],
          [1024, 82],
          [1032, 82],
          [1033, 82],
          [1280, 82],
          [1440, 82],
        ]) {
          await page.setViewportSize({ width, height: 900 });
          await expect(
            page.getByRole("navigation", { name: "Desktop menu" }),
          ).toBeVisible({
            visible: width >= 1024,
          });
          await expect(
            page.getByRole("button", { name: "Open menu" }),
          ).toBeVisible({
            visible: width < 1024,
          });
          await expect(
            page.getByRole("button", { name: "Desktop search" }),
          ).toBeVisible({
            visible: width >= 1024,
          });
          await expect(
            page.getByRole("button", { name: "Open search" }),
          ).toBeVisible({
            visible: width < 1024,
          });
          const expected =
            preset === "custom"
              ? width < 512
                ? 65
                : width < 1024
                  ? 81
                  : 97
              : height;
          await expect(page.locator("header")).toHaveCSS(
            "height",
            `${expected}px`,
          );
          if (headerWidth !== "full") {
            const gutter =
              preset !== "custom" && width >= 512 && width < 1024
                ? 32
                : width < 768
                  ? 16
                  : width < DESKTOP_MIN_PX
                    ? 32
                    : 40;
            await expect(page.locator("header")).toHaveCSS(
              "padding-left",
              `${gutter}px`,
            );
            await expect(page.locator("header")).toHaveCSS(
              "padding-right",
              `${gutter}px`,
            );
          }
          if (preset !== "custom") {
            const geometry = await page.locator("header").evaluate((header) => {
              const rect = header.getBoundingClientRect();
              const logo = header
                .querySelector("a svg")
                .getBoundingClientRect();
              return {
                logoWidth: logo.width,
                logoHeight: logo.height,
                logoCenter: logo.y + logo.height / 2,
                headerCenter: rect.y + rect.height / 2,
                combinedHeight:
                  rect.bottom -
                  document
                    .getElementById("announcement")
                    .getBoundingClientRect().top,
                overflow:
                  document.documentElement.scrollWidth >
                  document.documentElement.clientWidth,
              };
            });
            expect(geometry.logoWidth).toBe(144);
            expect(geometry.logoHeight).toBe(32);
            expect(
              Math.abs(geometry.logoCenter - geometry.headerCenter),
            ).toBeLessThanOrEqual(0.5);
            expect(geometry.combinedHeight).toBe(height + 44);
            expect(geometry.overflow).toBe(false);
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
});

test("compact navbar keeps hamburger and centered logo with desktop search at 1024px", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate((settings) => window.renderHeader(settings), {
      designSystemPreset: "aspen-2026",
      headerLayout: "compact",
      headerWidth: "stretch",
    });
    for (const width of [1023, 1024, 1033, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(
        page.getByRole("button", { name: "Open menu" }),
      ).toBeVisible();
      await expect(
        page.getByRole("navigation", { name: "Desktop menu" }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "Desktop search" }),
      ).toBeVisible({
        visible: width >= 1024,
      });
      const offset = await page.locator("header").evaluate((header) => {
        const logo = header.querySelector("a svg").getBoundingClientRect();
        const bounds = header.getBoundingClientRect();
        return Math.abs(logo.x + logo.width / 2 - bounds.x - bounds.width / 2);
      });
      expect(offset).toBeLessThan(1);
    }
  } finally {
    await browser.close();
  }
});

test("Header keeps Wishlist last and attaches the count to the Wishlist action", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    for (const [width, gap] of [
      [320, 12],
      [430, 12],
      [834, 16],
      [1720, 16],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      for (const wishlistCount of [0, 1, 20, 1234]) {
        await page.evaluate((settings) => window.renderHeader(settings), {
          designSystemPreset: "aspen-2026",
          headerWidth: "full",
          cartCount: 89,
          wishlistCount,
        });
        const account = page.getByRole("link", {
          name: "navigation.account",
        });
        const cart = page.getByRole("button", { name: "Open cart" });
        const wishlist = page.getByRole("link", { name: /^wishlist.open/ });
        const badge = wishlist.locator(".navbar-count");
        if (wishlistCount > 0) {
          await expect(badge).toHaveText(String(wishlistCount));
        } else {
          await expect(badge).toHaveCount(0);
        }
        await expect(cart.locator(".navbar-count")).toHaveText("89");
        const accountBox = await account.boundingBox();
        const cartBox = await cart.boundingBox();
        const wishlistBox = await wishlist.boundingBox();
        expect(cartBox.x - accountBox.x - accountBox.width).toBeCloseTo(gap);
        expect(wishlistBox.x - cartBox.x - cartBox.width).toBeCloseTo(gap);
        expect(wishlistBox.width).toBe(20);
        if (wishlistCount > 0) {
          const box = await badge.boundingBox();
          expect(box.x + box.width).toBeLessThanOrEqual(width);
          expect(box.x + box.width - wishlistBox.x).toBeCloseTo(29);
        }
      }
    }
    await page.evaluate(() =>
      window.renderHeader({
        designSystemPreset: "aspen-2026",
        headerWidth: "stretch",
        wishlistCount: 20,
        pcardWishlistAppearance: "themivo",
        pcardThemivoShowWishlistCount: false,
        themivoAppearance: { wishlistMode: "drawer" },
      }),
    );
    const drawerTrigger = page.getByRole("button", { name: "wishlist.title" });
    await expect(drawerTrigger).toBeVisible();
    await expect(drawerTrigger.locator(".navbar-count")).toHaveCount(0);
  } finally {
    await browser.close();
  }
});

test("Navbar switches wishlist icons while the floating launcher follows Themivo", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const headerLink = page.getByRole("link", { name: "wishlist.open" });
    const launcher = page.getByRole("link", { name: "wishlist.title" });
    for (const width of [390, 834, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const appearance of ["themivo", "aspen"]) {
        await page.evaluate((appearance) => {
          window.renderHeader({
            designSystemPreset: "aspen-2026",
            headerWidth: "full",
            wishlistCount: 2,
            pcardWishlistAppearance: appearance,
            themivoAppearance: {
              customIcon:
                "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'/%3E",
              launcherPosition: "bottom-right",
            },
          });
        }, appearance);
        await expect(headerLink.locator("img")).toHaveCount(
          appearance === "themivo" ? 1 : 0,
        );
        await expect(headerLink.locator("svg")).toHaveCount(
          appearance === "aspen" ? 1 : 0,
        );
        await expect(headerLink.locator(".navbar-count")).toHaveText("2");
        await expect(launcher.locator("img")).toHaveCount(1);
        await expect(launcher.locator(".navbar-count")).toHaveCount(0);
      }
    }
  } finally {
    await browser.close();
  }
});

test("Aspen and Themivo use independent navbar count settings", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const wishlist = page.locator('header a[href="/wishlist"]');
    for (const width of [390, 834, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [appearance, showAspen, showThemivo, expected] of [
        ["aspen", undefined, false, true],
        ["aspen", false, true, false],
        ["themivo", false, undefined, true],
        ["themivo", false, true, true],
        ["themivo", true, false, false],
      ]) {
        await page.evaluate(
          ({ appearance, showAspen, showThemivo }) => {
            window.renderHeader({
              designSystemPreset: "aspen-2026",
              headerWidth: "full",
              wishlistCount: 2,
              pcardWishlistAppearance: appearance,
              pcardAspenShowWishlistCount: showAspen,
              pcardThemivoShowWishlistCount: showThemivo,
            });
          },
          { appearance, showAspen, showThemivo },
        );
        await expect(wishlist).toBeVisible();
        const count = wishlist.locator(".navbar-count");
        if (expected) {
          await expect(count).toHaveText("2");
        } else {
          await expect(count).toHaveCount(0);
        }
      }
    }
  } finally {
    await browser.close();
  }
});

test("The navbar wishlist switch works in both appearances and leaves the launcher available", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style><div id="root"></div>`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const header = page.locator("header");
    const launcher = page.getByRole("link", { name: "wishlist.title" });
    for (const width of [390, 834, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const appearance of ["aspen", "themivo"]) {
        for (const showWishlist of [true, false]) {
          await page.evaluate(
            ({ appearance, showWishlist }) => {
              window.renderHeader({
                designSystemPreset: "aspen-2026",
                headerWidth: "full",
                wishlistCount: 2,
                pcardWishlistAppearance: appearance,
                pcardShowWishlistInNavbar: showWishlist,
                themivoAppearance: { launcherPosition: "bottom-right" },
              });
            },
            { appearance, showWishlist },
          );
          await expect(
            header.getByRole("link", { name: "wishlist.open" }),
          ).toHaveCount(showWishlist ? 1 : 0);
          await expect(
            header.getByRole("button", { name: "Open cart" }),
          ).toBeVisible();
          await expect(launcher).toBeVisible();
        }
      }
    }
  } finally {
    await browser.close();
  }
});

test("Portaled Cart Drawer covers the launcher in all four corners", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(
      `<style>${css}body{--topbar-height:44px}</style><div id="root"></div>`,
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const launcher = page.locator('.fixed[href="/wishlist"]');
    const drawer = page.locator('[role="dialog"]');
    for (const width of [390, 834, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const launcherCorner of [
        "top-left",
        "top-right",
        "bottom-left",
        "bottom-right",
      ]) {
        await page.evaluate((configuredCorner) => {
          window.checkoutClicks = 0;
          window.renderHeader({
            designSystemPreset: "aspen-2026",
            headerWidth: "full",
            wishlistCount: 2,
            testDrawerLayers: true,
            themivoAppearance: { launcherPosition: configuredCorner },
          });
        }, launcherCorner);
        await expect(launcher).toBeVisible();
        const corner = await launcher.boundingBox();
        expect(
          launcherCorner.endsWith("-left")
            ? corner.x
            : width - corner.x - corner.width,
        ).toBeCloseTo(16);
        if (launcherCorner.startsWith("top-")) {
          const header = await page.locator("header").boundingBox();
          expect(corner.y).toBeGreaterThan(header.y + header.height);
        }
        const launcherZ = await launcher.evaluate((node) =>
          Number(getComputedStyle(node).zIndex),
        );
        expect(launcherZ).toBeGreaterThan(0);
        await page.getByRole("button", { name: "Open cart" }).click();
        await expect(drawer).toBeVisible();
        const overlay = page.locator(".fixed.inset-0.backdrop-blur-xs");
        for (const modalLayer of [overlay, drawer]) {
          expect(
            await modalLayer.evaluate((node) =>
              Number(getComputedStyle(node).zIndex),
            ),
          ).toBeGreaterThan(launcherZ);
        }
        await expect
          .poll(() =>
            launcher.evaluate((node) => {
              const bounds = node.getBoundingClientRect();
              const hit = document.elementFromPoint(
                bounds.x + bounds.width / 2,
                bounds.y + bounds.height / 2,
              );
              return Boolean(
                hit?.closest(
                  '[role="dialog"], .fixed.inset-0.backdrop-blur-xs',
                ),
              );
            }),
          )
          .toBe(true);
        await page.getByRole("button", { name: "Checkout" }).click();
        expect(await page.evaluate(() => window.checkoutClicks)).toBe(1);
        await page.getByRole("button", { name: "Close cart" }).click();
        await expect(drawer).toHaveCount(0);
        await expect(launcher).toBeVisible();
      }
    }
  } finally {
    await browser.close();
  }
});
