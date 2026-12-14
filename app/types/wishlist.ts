export type WishlistApiResponse = {
  acceptsGuests?: boolean;
  themivo?: boolean;
  hiddenProductIds?: string[];
  loginRequired?: boolean;
  authenticated: boolean;
  savedProductCount?: number;
  savedVariantIds?: string[];
  productIds: string[];
  error?: string;
  setupRequired?: boolean;
};

export type ThemivoItem = {
  listId: string;
  productId: string;
  variantId: string;
  quantity?: number;
  addedAt?: number;
};

export type ThemivoList = {
  id: string;
  name: string;
  isDefault: boolean;
  itemCount?: number;
  version?: number;
  kind?: "wishlist" | "saved_for_later";
  shared: boolean;
  role: "owner" | "editor" | "viewer";
};

export const THEMIVO_CART_TRANSFER_ATTRIBUTE = "_aspen_wishlist_transfer";

export function isRestoreCartGroupMember(line: {
  attributes?: readonly { key: string }[];
  sellingPlanAllocation?: unknown;
  merchandise?: { quantityRule?: { minimum: number; increment: number } };
}) {
  const rule = line.merchandise?.quantityRule;
  return (
    Boolean(line.merchandise) &&
    line.sellingPlanAllocation === null &&
    (!rule || (rule.minimum === 1 && rule.increment === 1)) &&
    !line.attributes?.some(({ key }) => key !== THEMIVO_CART_TRANSFER_ATTRIBUTE)
  );
}

export function canSaveCartLineForLater(line: {
  quantity: number;
  attributes?: readonly { key: string }[] | null;
  sellingPlanAllocation?: unknown;
}) {
  return (
    Number.isInteger(line.quantity) &&
    line.quantity >= 1 &&
    line.quantity <= 999 &&
    !line.sellingPlanAllocation &&
    !line.attributes?.some(({ key }) => key !== THEMIVO_CART_TRANSFER_ATTRIBUTE)
  );
}
