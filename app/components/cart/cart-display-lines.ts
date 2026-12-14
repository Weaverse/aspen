import { isRestoreCartGroupMember } from "~/types/wishlist";
import type { CartLine } from "./cart-types";

export type CartDisplayLine = { line: CartLine; members?: CartLine[] };

export function getCartDisplayLines(lines: CartLine[]): CartDisplayLine[] {
  // Keep the Shopify lines intact so restore can still reconcile each receipt.
  const byVariant = new Map<string, CartLine[]>();
  for (const line of lines) {
    if (!isRestoreCartGroupMember(line)) {
      continue;
    }
    const variant = line.merchandise?.id;
    if (!variant) {
      continue;
    }
    const members = byVariant.get(variant) ?? [];
    members.push(line);
    byVariant.set(variant, members);
  }

  const rows: CartDisplayLine[] = [];
  for (const line of lines) {
    const members = byVariant.get(line.merchandise?.id);
    if (
      !members?.includes(line) ||
      members.length < 2 ||
      !members.some((member) => member.attributes.length > 0)
    ) {
      rows.push({ line });
    } else if (members[0] === line) {
      rows.push({ line: summarizeGroup(members), members });
    }
  }
  return rows;
}

function summarizeGroup(members: CartLine[]): CartLine {
  const primary =
    members.find((member) => !member.attributes.length) ?? members[0];
  const totalAmount = members.reduce(
    (total, member) => total + Number(member.cost.totalAmount.amount),
    0,
  );
  return {
    ...primary,
    quantity: members.reduce((total, member) => total + member.quantity, 0),
    isOptimistic: members.some((member) => member.isOptimistic),
    discountAllocations: members.flatMap(
      (member) => member.discountAllocations,
    ),
    cost: {
      ...primary.cost,
      totalAmount: { ...primary.cost.totalAmount, amount: String(totalAmount) },
    },
  };
}
