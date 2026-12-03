import { type ReactNode, useState } from "react";
import { Image } from "~/components/shopify-image";
import { WishlistIcon } from "./wishlist-icon";

export function WishlistEmptyImage({
  src,
  fallback,
}: {
  src?: string | null;
  fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <Image
      src={src}
      alt=""
      width={128}
      height={128}
      className="size-32 rounded-lg object-contain"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  ) : (
    (fallback ?? <WishlistIcon className="size-6" />)
  );
}
