import { useThemeSettings } from "@weaverse/hydrogen/react-router";
import { createElement } from "react";
import { useLocation, useRouteLoaderData } from "react-router";
import { variants } from "~/components/button";
import { NavbarCount } from "~/components/layout/navbar-count";
import Link from "~/components/link";
import { useThemivoTranslation } from "~/hooks/use-themivo-translation";
import type { RootLoader } from "~/root";
import { cn } from "~/utils/cn";
import { ThemivoWishlistDialog } from "./themivo-wishlist-dialog";
import { WishlistIcon } from "./wishlist-icon";
import { WISHLIST_POSITION_CLASSES } from "./wishlist-position";
import { useWishlist } from "./wishlist-provider";

export function ThemivoWishlistEntry({
  floating = false,
}: {
  floating?: boolean;
}) {
  const t = useThemivoTranslation({ respectAppearance: false });
  const {
    pcardWishlistAppearance = "aspen",
    pcardAspenShowWishlistCount = true,
    pcardThemivoShowWishlistCount = true,
    pcardShowWishlistInNavbar = true,
  } = useThemeSettings();
  const root = useRouteLoaderData<RootLoader>("root");
  const { key } = useLocation();
  const { count, error, themivo } = useWishlist();
  const appearance = root?.themivoAppearance;
  const position = appearance?.launcherPosition;
  if (!floating && !pcardShowWishlistInNavbar) {
    return null;
  }
  if (root?.themivoScriptShop) {
    return floating ? null : createElement("wl-count");
  }
  if (!themivo || (floating && !position)) {
    return null;
  }

  const mode = root?.themivoAppearance?.wishlistMode ?? "page";
  const useThemivoHeader = pcardWishlistAppearance === "themivo";
  const showCount =
    !floating &&
    (useThemivoHeader
      ? pcardThemivoShowWishlistCount
      : pcardAspenShowWishlistCount);
  const label = showCount
    ? t(
        count === 1 ? "wishlist.openOne" : "wishlist.open",
        { count },
        "wishlist.open",
      )
    : t("wishlist.title");
  const className = cn(
    "flex items-center justify-center",
    floating && position
      ? [
          variants({ variant: "secondary" }),
          "fixed z-(--z-floating-launcher) size-12 rounded-full p-0 shadow-md",
          "max-desktop:hover:bg-(--btn-secondary-bg) max-desktop:hover:text-(--btn-secondary-text) motion-reduce:transition-none",
          WISHLIST_POSITION_CLASSES[position],
          position.startsWith("top-") &&
            "top-[calc(var(--height-nav)+var(--topbar-height,var(--initial-topbar-height,0px))+var(--spacing)*4)]",
        ]
      : "relative size-5 shrink-0",
  );
  const icon = (
    <>
      <WishlistIcon
        className="size-5 shrink-0"
        fallback={floating ? "bookmark" : "heart"}
        useThemivoAppearance={floating || useThemivoHeader}
      />
      {showCount && <NavbarCount count={count} />}
    </>
  );

  return (
    <>
      {mode === "page" ? (
        <Link to="/wishlist" aria-label={label} className={className}>
          {icon}
        </Link>
      ) : (
        <ThemivoWishlistDialog
          key={key}
          mode={mode}
          label={label}
          triggerClassName={className}
        >
          {icon}
        </ThemivoWishlistDialog>
      )}
      {!floating && (
        <output className="sr-only">{error ? t(error) : ""}</output>
      )}
    </>
  );
}
