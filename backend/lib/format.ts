import { formatPrice } from "@/data/products";

export function formatRwf(amount: number) {
  return formatPrice(amount);
}

export function formatDate(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-RW", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "unpaid",
  "awaiting_payment",
  "paid",
  "failed",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export function paymentLabel(status: string | null | undefined) {
  switch (status) {
    case "paid":
      return "Paid";
    case "awaiting_payment":
      return "Awaiting payment";
    case "failed":
      return "Payment failed";
    default:
      return "Unpaid";
  }
}
