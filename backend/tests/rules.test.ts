import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DURATION_MS,
  withinHours,
  intersects,
  invoiceAmounts,
} from "../src/lib/rules.js";
import {
  canonical,
  mac,
  validMac,
  dateCode,
  parseDateCode,
} from "../src/lib/vnpay.js";
import { createReservationSchema } from "../src/validators/reservation.validator.js";
import { registerSchema } from "../src/validators/auth.validator.js";
const vn = (time: string) => new Date("2030-12-22T" + time + ":00+07:00");
test("Vietnam timezone independent of server timezone; full two hours must fit", () => {
  const start = vn("20:00");
  assert.equal(
    withinHours(start, new Date(+start + DURATION_MS), "08:00", "22:00"),
    true,
  );
  const tooLate = vn("20:30");
  assert.equal(
    withinHours(tooLate, new Date(+tooLate + DURATION_MS), "08:00", "22:00"),
    false,
  );
  const tooEarly = vn("07:30");
  assert.equal(
    withinHours(tooEarly, new Date(+tooEarly + DURATION_MS), "08:00", "22:00"),
    false,
  );
});
test("overnight opening hours and boundary", () => {
  for (const [start, expected] of [
    ["22:00", true],
    ["01:00", true],
    ["02:00", false],
    ["15:00", false],
  ] as const) {
    const d = vn(start);
    assert.equal(
      withinHours(d, new Date(+d + DURATION_MS), "20:00", "03:00"),
      expected,
    );
  }
});
test("overlap includes partial and nested; touching intervals allowed", () => {
  assert.equal(
    intersects(vn("10:00"), vn("12:00"), vn("11:59"), vn("13:59")),
    true,
  );
  assert.equal(
    intersects(vn("10:00"), vn("12:00"), vn("10:30"), vn("11:30")),
    true,
  );
  assert.equal(
    intersects(vn("10:00"), vn("12:00"), vn("12:00"), vn("14:00")),
    false,
  );
});
test("invoice uses integer VND, full/deposit, deposit capped at total", () => {
  assert.deepEqual(invoiceAmounts(50000, 120000, "full", 50000), {
    total: 170000,
    amountDue: 170000,
    balanceDue: 0,
  });
  assert.deepEqual(invoiceAmounts(50000, 120000, "deposit", 50000), {
    total: 170000,
    amountDue: 50000,
    balanceDue: 120000,
  });
  assert.deepEqual(invoiceAmounts(50000, 0, "deposit", 100000), {
    total: 50000,
    amountDue: 50000,
    balanceDue: 0,
  });
});
test("VNPAY canonicalization, HMAC tampering and date serialization", () => {
  const secret = "unit-test-secret",
    p = { vnp_TxnRef: "abc", vnp_Amount: "5000000", vnp_OrderInfo: "A B" };
  assert.equal(
    canonical(p),
    "vnp_Amount=5000000&vnp_OrderInfo=A+B&vnp_TxnRef=abc",
  );
  const signature = mac(canonical(p), secret);
  assert.equal(
    validMac(canonical({ ...p, vnp_SecureHash: signature }), signature, secret),
    true,
  );
  assert.equal(
    validMac(canonical({ ...p, vnp_Amount: "1" }), signature, secret),
    false,
  );
  assert.equal(validMac(canonical(p), "x", secret), false);
  const d = vn("11:30");
  assert.equal(dateCode(d), "20301222113000");
  assert.equal(+parseDateCode(dateCode(d))!, +d);
  assert.equal(parseDateCode("20300231113000"), null);
});
test("validation rejects past date, decimal count, invalid IDs and long UTF-8 bcrypt password", () => {
  const input = {
    restaurant: "a".repeat(24),
    table: "b".repeat(24),
    startAt: new Date(Date.now() + 86400000).toISOString(),
    guestCount: 2,
  };
  assert.equal(createReservationSchema.safeParse(input).success, true);
  assert.equal(
    createReservationSchema.safeParse({
      ...input,
      startAt: "2020-01-01T00:00:00Z",
    }).success,
    false,
  );
  assert.equal(
    createReservationSchema.safeParse({ ...input, guestCount: 2.5 }).success,
    false,
  );
  assert.equal(
    createReservationSchema.safeParse({ ...input, table: "T01" }).success,
    false,
  );
  assert.equal(
    registerSchema.safeParse({
      fullName: "Test User",
      email: "test@example.com",
      password: "ắ".repeat(30),
    }).success,
    false,
  );
});
