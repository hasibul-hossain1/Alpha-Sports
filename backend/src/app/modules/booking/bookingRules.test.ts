import assert from "node:assert/strict";
import { test } from "node:test";
import { getPaymentHold } from "./bookingRules.js";

const createdAt = new Date("2026-12-24T10:00:00Z");
const at = (time: string) => new Date(`2026-12-24T${time}:00Z`);

test("paying online keeps the slot for 10 more minutes", () => {
  const hold = getPaymentHold({ createdAt, expiresAt: at("10:10") }, at("10:08"));
  assert.deepEqual(hold, at("10:18"));
});

test("the hold ends 30 minutes after the booking was made", () => {
  const hold = getPaymentHold({ createdAt, expiresAt: at("10:28") }, at("10:25"));
  assert.deepEqual(hold, at("10:30"));
});

test("a later hold is never shortened", () => {
  // Staff rejected a payment two hours later, which gave the customer 10 new minutes.
  const hold = getPaymentHold({ createdAt, expiresAt: at("12:10") }, at("12:03"));
  assert.deepEqual(hold, at("12:10"));
});
