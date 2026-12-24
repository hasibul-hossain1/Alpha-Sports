import assert from "node:assert/strict";
import { test } from "node:test";
import { readValidation } from "./gateway.js";

const bookingId = "6f1c1c0e-6f0f-4b8e-9d0a-0d8a5d1f2a11";
const valid = {
  status: "VALID",
  tran_id: "AS0123456789ABCDEF0123",
  amount: "500.00",
  currency_type: "BDT",
  value_a: bookingId,
  risk_level: "0",
};

test("a valid payment is read with the amount SSLCommerz received", () => {
  assert.deepEqual(readValidation(valid), {
    bookingId,
    transactionId: "AS0123456789ABCDEF0123",
    amount: 500,
    isRisky: false,
  });
});

test("a payment that was validated before is accepted again", () => {
  assert.equal(readValidation({ ...valid, status: "VALIDATED" })?.amount, 500);
});

test("a risky payment is marked for checking", () => {
  assert.equal(readValidation({ ...valid, risk_level: "1" })?.isRisky, true);
});

for (const [name, change] of Object.entries({
  "failed status": { status: "INVALID_TRANSACTION" },
  "other currency": { currency_type: "USD" },
  "missing booking": { value_a: "" },
  "part of a taka": { amount: "500.50" },
  "zero amount": { amount: "0.00" },
})) {
  test(`a payment is refused: ${name}`, () => {
    assert.equal(readValidation({ ...valid, ...change }), null);
  });
}

test("an unexpected answer is refused", () => {
  assert.equal(readValidation("Service unavailable"), null);
});
