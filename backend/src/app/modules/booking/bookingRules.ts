const minuteMs = 60 * 1000;
const holdMs = 10 * minuteMs;
const longestHoldMs = 30 * minuteMs;

export function getPendingExpiry(now = new Date()): Date {
  return new Date(now.getTime() + holdMs);
}

// Gives the customer time to finish an online payment. The limit stops repeated attempts from keeping a slot.
export function getPaymentHold(booking: { createdAt: Date; expiresAt: Date }, now: Date): Date {
  const extended = Math.min(getPendingExpiry(now).getTime(), booking.createdAt.getTime() + longestHoldMs);
  return new Date(Math.max(booking.expiresAt.getTime(), extended));
}
