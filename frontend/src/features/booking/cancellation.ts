import type { BookingDetails } from "./types";

const customerNoticeMs = 24 * 60 * 60 * 1000;

export function isInCustomerTime(booking: BookingDetails, now: number): boolean {
  return Date.parse(booking.startAt) - now >= customerNoticeMs;
}

// What the turf keeps of the money already paid. The API applies the same rule when it cancels:
// nothing when the turf cancels, half of the advance when the customer cancels in time, and otherwise all of it.
export function getKeptAmount(booking: BookingDetails, cancelledBy: "turf" | "customer", now: number): number {
  if (cancelledBy === "turf") return 0;
  const { advanceRequired, paid, refunded } = booking.balance;
  const fee = isInCustomerTime(booking, now) ? Math.floor(advanceRequired / 2) : advanceRequired;
  return Math.min(paid - refunded, fee);
}
