// The browser callback only decides WHERE to navigate. It never settles a payment.
import { canonical, gatewayConfig, validMac } from "./vnpay.js";

export function paymentResultOrigin(raw = process.env.VNPAY_FRONTEND_URL): URL | null {
  try {
    const url = new URL(raw?.trim() ?? "");
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (
      (url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) ||
      url.username || url.password || url.search || url.hash ||
      url.pathname !== "/"
    ) return null;
    // A deployed production frontend must use HTTPS.
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") return null;
    return new URL(url.origin);
  } catch {
    return null;
  }
}

export function verifiedReturnReference(query: Record<string, unknown>) {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(query)) {
    if (!/^vnp_[A-Za-z0-9_]+$/.test(key) || typeof value !== "string") return null;
    params[key] = value;
  }
  try {
    const config = gatewayConfig();
    if (
      params.vnp_TmnCode !== config.tmnCode ||
      !/^[a-f0-9]{24}$/i.test(params.vnp_TxnRef ?? "") ||
      !/^[1-9]\d{0,11}$/.test(params.vnp_Amount ?? "") ||
      !validMac(canonical(params), params.vnp_SecureHash ?? "", config.secret)
    ) return null;
    return { paymentId: params.vnp_TxnRef, amount: params.vnp_Amount };
  } catch {
    return null;
  }
}

export function paymentResultUrl(origin: URL, paymentId: string): string {
  // No destination, amount, status, token or gateway signature from the browser is forwarded.
  const url = new URL("/payment-result", origin);
  url.searchParams.set("payment", paymentId);
  return url.toString();
}
