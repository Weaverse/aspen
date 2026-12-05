import { getShopPayButtonUrl } from "@shopify/hydrogen";
import { useTranslation } from "@weaverse/hydrogen/react-router";

export function ShopPayButton({
  variantIdsAndQuantities,
}: {
  variantIdsAndQuantities: {
    id: string;
    quantity: number;
  }[];
}) {
  const { t } = useTranslation();
  const href = getShopPayButtonUrl({ variants: variantIdsAndQuantities });
  if (!href) {
    return null;
  }

  return (
    <a
      aria-label={t("product.buyWithShopPay")}
      className="flex w-full items-center justify-center rounded-[var(--Radius-border-radius-sm,var(--radius-sm,8px))] bg-shop-pay px-6 py-5 transition-colors hover:bg-shop-pay-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-body motion-reduce:transition-none"
      href={href}
    >
      {/* oxlint-disable-next-line nextjs/no-img-element -- The Figma logo is a small, dimensioned local asset. */}
      <img
        alt=""
        className="h-4 w-auto"
        height={164}
        src="/assets/product/shop-pay.png"
        width={683}
      />
    </a>
  );
}
