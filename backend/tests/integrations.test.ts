import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_GEMINI_MODEL, generateReply } from "../src/lib/gemini.js";
import { ApiError } from "../src/lib/http.js";
import { fieldString, mac, queryResponseFields, verifyQueryResult, queryRequestFields, gatewayConfig, paymentUrl, canonical, validMac } from "../src/lib/vnpay.js";

const expected = { tmnCode: "TEST0001", secret: "fixture-key", id: "a".repeat(24), amount: 50000, expired: true };
const fields = {
  vnp_ResponseId: "TEST01", vnp_Command: "querydr", vnp_ResponseCode: "00", vnp_Message: "OK",
  vnp_TmnCode: expected.tmnCode, vnp_TxnRef: expected.id, vnp_Amount: "5000000",
  vnp_BankCode: "NCB", vnp_PayDate: "20261221120000", vnp_TransactionNo: "12345",
  vnp_TransactionType: "01", vnp_TransactionStatus: "00", vnp_OrderInfo: "Test",
};
const signed = (extra: Record<string, string> = {}) => {
  const data = { ...fields, ...extra };
  return { ...data, vnp_SecureHash: mac(fieldString(queryResponseFields, data), expected.secret) };
};
test("QueryDr uses provider field order and verifies successful payment, reference, merchant and amount", () => {
  assert.equal(queryRequestFields.join("|"), "vnp_RequestId|vnp_Version|vnp_Command|vnp_TmnCode|vnp_TxnRef|vnp_TransactionDate|vnp_CreateDate|vnp_IpAddr|vnp_OrderInfo");
  assert.equal(fieldString(queryResponseFields, fields), "TEST01|querydr|00|OK|TEST0001|" + expected.id + "|5000000|NCB|20261221120000|12345|01|00|Test||");
  assert.equal(verifyQueryResult(signed(), expected)?.status, "paid");
  assert.equal(verifyQueryResult({ ...signed(), vnp_Amount: "1" }, expected), null);
  for (const extra of [
    { vnp_Amount: "1" }, { vnp_TxnRef: "b".repeat(24) }, { vnp_TmnCode: "TEST0002" },
    { vnp_TransactionType: "02" }, { vnp_PayDate: "20260231120000" },
    { vnp_TransactionNo: "0" }, { vnp_Command: "refund" }, { vnp_ResponseCode: "91" },
  ]) assert.equal(verifyQueryResult(signed(extra), expected), null);
});
test("QueryDr pending, reversal or missing result cannot unlock checkout; explicit error only after expiry", () => {
  for (const status of ["01", "04", "05", "06", "07", "09"])
    assert.equal(verifyQueryResult(signed({ vnp_TransactionStatus: status }), expected), null);
  const failed = signed({ vnp_TransactionStatus: "02" });
  assert.equal(verifyQueryResult(failed, { ...expected, expired: false }), null);
  assert.equal(verifyQueryResult(failed, expected)?.status, "failed");
});
test("VNPAY checkout rejects non-HTTPS configuration and signs exact integer VND amount", () => {
  process.env.VNPAY_TMN_CODE = expected.tmnCode;
  process.env.VNPAY_HASH_SECRET = expected.secret;
  process.env.VNPAY_RETURN_URL = "http://localhost:5000/return";
  assert.throws(gatewayConfig, ApiError);
  process.env.VNPAY_RETURN_URL = "https://example.test/return";
  const url = new URL(paymentUrl(expected.id, expected.amount, "127.0.0.1", new Date(), new Date(Date.now() + 900000)));
  const params = Object.fromEntries(url.searchParams);
  assert.equal(url.hostname, "sandbox.vnpayment.vn");
  assert.equal(params.vnp_Amount, "5000000");
  assert.ok(validMac(canonical(params), params.vnp_SecureHash, expected.secret));
});
test("Gemini sends backend-only key, bounded conversation and no tools; discards thought text", async () => {
  process.env.GEMINI_API_KEY = "fixture-key";
  delete process.env.GEMINI_MODEL;
  const mockFetch: typeof fetch = async (url, init) => {
    assert.ok(String(url).endsWith(DEFAULT_GEMINI_MODEL + ":generateContent"));
    assert.ok(!String(url).includes("fixture-key"));
    assert.equal(new Headers(init?.headers).get("x-goog-api-key"), "fixture-key");
    const body = JSON.parse(String(init?.body));
    assert.equal(body.tools, undefined);
    assert.deepEqual(body.contents.map((c: { role: string }) => c.role), ["user", "model", "user"]);
    return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: "private thought", thought: true }, { text: "Món này giá 50.000 đồng." }] } }] });
  };
  assert.equal(await generateReply("Public menu", "Giá bao nhiêu?", [{ question: "Có món gì?", reply: "Có món A." }], mockFetch), "Món này giá 50.000 đồng.");
});
test("Gemini reports missing key, quota, invalid credentials/model, empty response and timeout without leaking provider detail", async () => {
  delete process.env.GEMINI_API_KEY;
  await assert.rejects(generateReply("scope", "hello"), { status: 503 });
  process.env.GEMINI_API_KEY = "fixture-key";
  for (const [status, expectedStatus] of [[429, 429], [403, 503], [404, 503], [500, 502]]) {
    await assert.rejects(generateReply("scope", "hello", [], async () => new Response("private upstream message", { status })),
      (e: unknown) => e instanceof ApiError && e.status === expectedStatus && !e.message.includes("private upstream"));
  }
  await assert.rejects(generateReply("scope", "hello", [], async () => Response.json({ candidates: [] })), { status: 502 });
  await assert.rejects(generateReply("scope", "hello", [], async () => { throw new Error("private network info"); }), { status: 502 });
});
