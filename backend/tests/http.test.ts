import { test } from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/app.js";
import type { AddressInfo } from "node:net";
test("HTTP middleware blocks unauthenticated mutation, invalid JSON, forged IPN and reports disconnected DB", async () => {
  process.env.JWT_SECRET = "synthetic-test-secret-not-for-production";
  process.env.VNPAY_TMN_CODE = "TEST0001";
  process.env.VNPAY_HASH_SECRET = "synthetic-signing-key";
  process.env.VNPAY_RETURN_URL = "https://example.test/return";
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((r) => server.once("listening", r));
  const url =
    "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/api";
  try {
    for (const [path, method] of [
      ["/reservations", "POST"],
      ["/admin/users", "GET"],
      ["/orders/preorder", "PUT"],
      ["/payments/checkout", "POST"],
      ["/payments/" + "a".repeat(24) + "/query", "POST"],
      ["/menu", "POST"],
      ["/chat", "POST"],
      ["/reviews", "POST"],
      ["/notifications", "GET"],
    ]) {
      const response = await fetch(url + path, { method });
      assert.equal(response.status, 401, path);
    }
    const returnPage = await fetch(url + "/payments/vnpay/return?vnp_ResponseCode=00&vnp_OrderInfo=<script>");
    assert.equal(returnPage.status, 200);
    const html = await returnPage.text();
    assert.ok(html.includes("không xác nhận"));
    assert.ok(!html.includes("<script>"));
    assert.equal((await fetch(url + "/no-route")).status, 404);
    assert.equal((await fetch(url + "/health")).status, 503);
    assert.equal(
      (
        await fetch(url + "/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{",
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await (
          await fetch(
            url +
              "/payments/vnpay/ipn?vnp_TmnCode=TEST0001&vnp_SecureHash=" +
              "0".repeat(128),
          )
        ).json()
      ).RspCode,
      "97",
    );
    assert.equal(
      (
        await fetch(url + "/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "not-email" }),
        })
      ).status,
      400,
    );
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((e) => (e ? reject(e) : resolve())),
    );
  }
});

test("VNPAY browser return uses an authenticated reference and configured origin only; fallback for native or invalid callbacks", async (t) => {
  const { Payment } = await import("../src/models/Commerce.js");
  const { canonical, mac } = await import("../src/lib/vnpay.js");
  const { paymentResultOrigin } = await import("../src/lib/payment-return.js");
  const previous = process.env.VNPAY_FRONTEND_URL;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "test";
  process.env.VNPAY_FRONTEND_URL = "http://localhost:8081";
  process.env.VNPAY_TMN_CODE = "TEST0001";
  process.env.VNPAY_HASH_SECRET = "synthetic-signing-key";
  process.env.VNPAY_RETURN_URL = "https://example.test/return";
  const id = "a".repeat(24);
  let attempt: { amount: number; method: string; returnToWeb: boolean } | null = {
    amount: 50000, method: "vnpay", returnToWeb: true,
  };
  let reads = 0;
  const query = {
    select() { return query; },
    maxTimeMS() { return query; },
    async lean() { return attempt; },
  };
  t.mock.method(Payment, "findById", (value: string) => {
    assert.equal(value, id);
    reads++;
    return query;
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((r) => server.once("listening", r));
  const url = "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/api/payments/vnpay/return";
  const signed = (overrides: Record<string, string> = {}) => {
    const fields: Record<string, string> = {
      vnp_TxnRef: id,
      vnp_TmnCode: "TEST0001",
      vnp_Amount: "5000000",
      vnp_ResponseCode: "00",
      vnp_TransactionStatus: "00",
      ...overrides,
    };
    return new URLSearchParams({ ...fields, vnp_SecureHash: mac(canonical(fields), "synthetic-signing-key") }).toString();
  };
  const get = (qs: string) => fetch(url + "?" + qs, { redirect: "manual" });
  try {
    for (const bad of ["https://evil.test/path", "http://evil.test", "javascript:alert(1)", "https://user:password@host.test", "https://host.test/?next=x"])
      assert.equal(paymentResultOrigin(bad), null, bad);
    assert.equal(paymentResultOrigin("https://frontend.example")?.origin, "https://frontend.example");
    const result = await get(signed());
    assert.equal(result.status, 303);
    assert.equal(result.headers.get("location"), "http://localhost:8081/payment-result?payment=" + id);
    assert.equal(result.headers.get("cache-control"), "no-store");
    assert.equal(result.headers.get("referrer-policy"), "no-referrer");
    assert.equal(reads, 1);
    // A signed failure is allowed to navigate too, but never conveys a “paid” status.
    const failed = await get(signed({ vnp_ResponseCode: "24", vnp_TransactionStatus: "02" }));
    assert.equal(failed.headers.get("location"), result.headers.get("location"));
    const beforeForged = reads;
    for (const forged of [
      signed().replace("vnp_Amount=5000000", "vnp_Amount=1"),
      signed({ vnp_TmnCode: "TEST0002" }),
      signed() + "&next=https://evil.test",
      signed() + "&vnp_Amount=5000000",
    ]) {
      assert.equal((await get(forged)).status, 200);
    }
    assert.equal(reads, beforeForged);
    assert.equal((await get(signed({ vnp_Amount: "1000000" }))).status, 200);
    attempt = { amount: 50000, method: "vnpay", returnToWeb: false };
    assert.equal((await get(signed())).status, 200);
    attempt = null;
    assert.equal((await get(signed())).status, 200);
    attempt = { amount: 50000, method: "vnpay", returnToWeb: true };
    process.env.VNPAY_FRONTEND_URL = "javascript:alert(1)";
    assert.equal((await get(signed())).status, 200);
    process.env.VNPAY_FRONTEND_URL = "http://localhost:8081";
    process.env.NODE_ENV = "production";
    assert.equal((await get(signed())).status, 200);
    // Result data is not exposed without authentication.
    const unauthenticated = await fetch(url.replace("/vnpay/return", "/" + id));
    assert.equal(unauthenticated.status, 401);
  } finally {
    if (previous === undefined) delete process.env.VNPAY_FRONTEND_URL;
    else process.env.VNPAY_FRONTEND_URL = previous;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    await new Promise<void>((resolve, reject) => server.close((e) => e ? reject(e) : resolve()));
  }
});
