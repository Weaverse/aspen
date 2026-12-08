import { StrictMode, startTransition } from "react";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";
import { getDocumentNonce, NonceProvider } from "~/utils/csp";

if (!window.location.origin.includes("webcache.googleusercontent.com")) {
  const nonce = getDocumentNonce(document);
  startTransition(() => {
    hydrateRoot(
      document,
      <StrictMode>
        <NonceProvider value={nonce}>
          <HydratedRouter />
        </NonceProvider>
      </StrictMode>,
    );
  });
}
