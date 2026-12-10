import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { ShopifyScripts } from "@shopify/hydrogen/react";
import { build } from "esbuild";
import { useEffect, useState } from "react";
import { renderToString } from "react-dom/server";
import { StorefrontScripts } from "../app/components/root/storefront-scripts";
import { NonceProvider, useNonce } from "../app/utils/csp";

const nonce = "aspen-document-hydration-test";
const options = {
  shop: {
    shopId: "gid://shopify/Shop/1",
    storefrontId: "1",
    myshopifyDomain: "aspen-test.myshopify.com",
  },
  i18n: { country: "US", language: "EN", currency: "USD" },
  consent: { mode: "no-banner" },
} as const;

function Fixture({ bounded }: { bounded: boolean }) {
  const [count, setCount] = useState(0);
  const cspNonce = useNonce();
  useEffect(() => {
    document.documentElement.dataset.clientNonce = cspNonce;
    document.documentElement.dataset.hydrated = "true";
  }, [cspNonce]);
  const Scripts = bounded ? StorefrontScripts : ShopifyScripts;
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <Scripts {...options} nonce={cspNonce} />
      </head>
      <body>
        <button type="button" onClick={() => setCount(count + 1)}>
          Count {count}
        </button>
      </body>
    </html>
  );
}

const browserSource = `
import {useEffect,useState} from 'react';
import {hydrateRoot} from 'react-dom/client';
import {ShopifyScripts} from '@shopify/hydrogen/react';
import {StorefrontScripts} from './app/components/root/storefront-scripts';
import {getDocumentNonce,NonceProvider,useNonce} from './app/utils/csp';
const options=${JSON.stringify(options)};
function Fixture({bounded}) {
 const [count,setCount]=useState(0), cspNonce=useNonce();
 useEffect(()=>{document.documentElement.dataset.clientNonce=cspNonce;document.documentElement.dataset.hydrated='true'},[cspNonce]);
 const Scripts=bounded?StorefrontScripts:ShopifyScripts;
 return <html lang="en"><head><meta charSet="utf-8"/><Scripts {...options} nonce={cspNonce}/></head><body><button type="button" onClick={()=>setCount(count+1)}>Count {count}</button></body></html>;
}
window.hydrationErrors=[];
const nonce=getDocumentNonce(document);
hydrateRoot(document,<NonceProvider value={nonce}><Fixture bounded={location.pathname==='/bounded'}/></NonceProvider>,{onRecoverableError:error=>window.hydrationErrors.push(error.message)});
`;
const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: browserSource, loader: "tsx", resolveDir: root },
  bundle: true,
  write: false,
  format: "iife",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
});
const browser = await chromium.launch();
try {
  for (const width of [390, 768, 1440]) {
    for (const bounded of [false, true]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") {
          errors.push(message.text());
        }
      });
      const markup = renderToString(
        <NonceProvider value={nonce}>
          <Fixture bounded={bounded} />
        </NonceProvider>,
      );
      const html = markup
        .replace(
          "<head>",
          `<head><script defer src="/injected.js" nonce="cdn-injected-nonce"></script>`,
        )
        .replace(
          "</body>",
          `<script src="/hydrate.js" nonce="${nonce}"></script></body>`,
        );
      await page.route("**/*", (route) => {
        const path = new URL(route.request().url()).pathname;
        if (path === "/hydrate.js") {
          return route.fulfill({
            contentType: "text/javascript",
            body: bundle.outputFiles[0].text,
          });
        }
        if (path === "/bounded" || path === "/unbounded") {
          return route.fulfill({
            contentType: "text/html",
            headers: {
              "Content-Security-Policy": `script-src 'nonce-${nonce}' 'nonce-cdn-injected-nonce' 'strict-dynamic'; connect-src *`,
            },
            body: html,
          });
        }
        return route.fulfill({ contentType: "text/javascript", body: "" });
      });
      await page.goto(
        `https://aspen.test/${bounded ? "bounded" : "unbounded"}`,
      );
      await page.waitForSelector('html[data-hydrated="true"]');
      await page.getByRole("button", { name: "Count 0", exact: true }).click();
      await page
        .getByRole("button", { name: "Count 1", exact: true })
        .waitFor();
      const recoveries = await page.evaluate(
        () => (window as any).hydrationErrors as string[],
      );
      if (bounded) {
        assert.deepEqual(
          recoveries,
          [],
          `Unexpected hydration recovery at ${width}px`,
        );
        assert.equal(
          await page.locator("html").getAttribute("data-client-nonce"),
          nonce,
        );
        assert.equal(
          await page.locator("#shopify-global-bootstrap").count(),
          1,
        );
        assert.equal(
          await page
            .locator("#shopify-global-bootstrap")
            .evaluate((element: HTMLScriptElement) => element.nonce),
          nonce,
        );
        assert.ok(
          !errors.some((error) => /hydration|#418/i.test(error)),
          errors.join("\n"),
        );
      } else {
        assert.ok(
          recoveries.some((error) => error.includes("#418")),
          "Negative control must reproduce the injected-script mismatch",
        );
      }
      console.log(
        `${width}px ${bounded ? "boundary: no hydration mismatch" : "negative control: reproduced #418"}`,
      );
      await page.close();
    }
  }
} finally {
  await browser.close();
}
