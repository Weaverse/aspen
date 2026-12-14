import { useTranslation } from "@weaverse/hydrogen/react-router";
import { cn } from "~/utils/cn";
import type { CartLine } from "./cart-types";
import { CART_DRAWER_QUANTITY_SIZE_CLASS } from "./drawer-frame";
import { canAdjustLineQuantity, useCartStore } from "./store";

export function CartLineQuantityAdjust({
  line,
  members,
  disabled = false,
}: {
  line: CartLine;
  members?: CartLine[];
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const decreaseLine =
    members?.find((member) => member.attributes.length === 0) ??
    members?.[0] ??
    line;
  const removeOnDecrease = Boolean(
    members && members.length > 1 && decreaseLine?.quantity === 1,
  );
  const canIncrease = useCartStore((state) =>
    canAdjustLineQuantity(state, line?.id, 1),
  );
  const canDecrease = useCartStore(
    (state) =>
      removeOnDecrease || canAdjustLineQuantity(state, decreaseLine?.id, -1),
  );
  const isPending = useCartStore((state) =>
    state.pendingLineUpdates.has(line?.id),
  );
  if (!line || typeof line.quantity === "undefined") {
    return null;
  }

  const { id: lineId, quantity } = line;

  function decrease() {
    const cart = useCartStore.getState();
    if (removeOnDecrease) {
      cart.stageLineRemoval(decreaseLine.id);
    } else {
      cart.adjustLineQuantity(decreaseLine.id, -1);
    }
  }

  return (
    <fieldset
      className={cn(
        "inline-flex shrink-0 items-stretch overflow-hidden rounded-(--radius-sm) bg-(--color-background-subtle) font-dm-sans font-semibold text-[14px] text-body leading-none tracking-[0.02em]",
        CART_DRAWER_QUANTITY_SIZE_CLASS,
      )}
      aria-label={t("product.quantityValue", { quantity })}
      aria-busy={isPending}
    >
      <button
        type="button"
        className="flex w-8 shrink-0 flex-col items-center justify-center py-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-body disabled:cursor-not-allowed disabled:text-(--color-text-light)"
        disabled={disabled || !canDecrease || quantity <= 1}
        aria-label={t("product.decreaseQuantity")}
        onClick={decrease}
      >
        <span aria-hidden="true">-</span>
      </button>
      <span
        aria-hidden="true"
        className="w-px shrink-0 self-stretch bg-white/20"
      />
      <output
        className="flex min-w-0 flex-1 flex-col items-center justify-center py-2"
        aria-live="polite"
      >
        {quantity}
      </output>
      <span
        aria-hidden="true"
        className="w-px shrink-0 self-stretch bg-white/20"
      />
      <button
        type="button"
        className="flex w-8 shrink-0 flex-col items-center justify-center py-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-body disabled:cursor-not-allowed disabled:text-(--color-text-light)"
        disabled={disabled || !canIncrease}
        title={
          !canIncrease
            ? t(
                isPending
                  ? "cart.updatingQuantity"
                  : "cart.quantityLimitReached",
              )
            : undefined
        }
        aria-label={t("product.increaseQuantity")}
        onClick={() => useCartStore.getState().adjustLineQuantity(lineId, 1)}
      >
        <span aria-hidden="true">+</span>
      </button>
    </fieldset>
  );
}
