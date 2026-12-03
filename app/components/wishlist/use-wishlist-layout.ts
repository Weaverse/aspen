import { useEffect, useState } from "react";

const LAYOUT_STORAGE_KEY = "aspen:themivo-wishlist-layout";
type Layout = "grid" | "list";

export function useWishlistLayout(defaultLayout: Layout, allowSwitch: boolean) {
  const [preferredLayout, setPreferredLayout] = useState<Layout>();

  useEffect(() => {
    if (!allowSwitch) {
      return;
    }
    try {
      const saved = localStorage.getItem(LAYOUT_STORAGE_KEY);
      if (saved === "grid" || saved === "list") {
        setPreferredLayout(saved);
      }
    } catch {
      // The layout can still be changed when storage is unavailable.
    }
  }, [allowSwitch]);

  function chooseLayout(next: Layout) {
    if (!allowSwitch) {
      return;
    }
    setPreferredLayout(next);
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, next);
    } catch {
      // Keep the current choice for this view.
    }
  }

  return {
    layout: (allowSwitch ? preferredLayout : undefined) ?? defaultLayout,
    chooseLayout,
  };
}
