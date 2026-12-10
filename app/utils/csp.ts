import { createContext, useContext } from "react";

const NonceContext = createContext<string | undefined>(undefined);

export const NonceProvider = NonceContext.Provider;

export function getDocumentNonce(document: Document) {
  // CDN-injected scripts can carry a different nonce and precede our scripts.
  return (
    document.querySelector<HTMLScriptElement>("#shopify-global-bootstrap")
      ?.nonce ||
    document.querySelector<HTMLScriptElement>(
      'script[type="module"][nonce]:not([src])',
    )?.nonce ||
    undefined
  );
}

export function useNonce() {
  return useContext(NonceContext);
}
