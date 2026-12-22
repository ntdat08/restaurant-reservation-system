export const DURATION_MS = 2 * 60 * 60 * 1000;
export const ACTIVE_RESERVATIONS = ["pending", "confirmed"] as const;
export const RESERVATION_STATUSES = [
  "pending",
  "confirmed",
  "rejected",
  "cancelled",
  "completed",
] as const;
export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
] as const;
export const PAYMENT_STATUSES = [
  "unpaid",
  "processing",
  "paid",
  "failed",
  "refunded",
] as const;
export const minutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
// Restaurants use Vietnam local time, irrespective of server/device timezone.
// Supports overnight hours; equal open/close is not allowed (not 24h).
export function withinHours(
  startAt: Date,
  endAt: Date,
  opening: string,
  closing: string,
) {
  const local = new Date(startAt.getTime() + 7 * 3600000);
  const start =
    local.getUTCHours() * 60 +
    local.getUTCMinutes() +
    local.getUTCSeconds() / 60 +
    local.getUTCMilliseconds() / 60000;
  const duration = (endAt.getTime() - startAt.getTime()) / 60000;
  const open = minutes(opening),
    close = minutes(closing);
  if (open === close || duration <= 0) return false;
  if (close > open) return start >= open && start + duration <= close;
  const adjusted = start < open ? start + 1440 : start;
  return adjusted >= open && adjusted + duration <= close + 1440;
}
export function intersects(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) {
  return aStart < bEnd && aEnd > bStart;
}
export function invoiceAmounts(
  fee: number,
  order: number,
  mode: "full" | "deposit",
  deposit: number,
) {
  const total = fee + order;
  const amountDue = mode === "full" ? total : Math.min(total, deposit);
  return { total, amountDue, balanceDue: total - amountDue };
}
export function localDateTime(date: Date) {
  return new Date(date.getTime() + 7 * 3600000).toISOString().slice(0, 19);
}
