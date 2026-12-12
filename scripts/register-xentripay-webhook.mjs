/**
 * Registers the SmartLink webhook with XentriPay production.
 *
 * Usage:
 *   node scripts/register-xentripay-webhook.mjs
 *
 * Requires env:
 *   XENTRIPAY_API_KEY
 *   XENTRIPAY_BUSINESS_ACCOUNT_ID
 *   NEXT_PUBLIC_SITE_URL  (public HTTPS origin)
 * Optional:
 *   XENTRIPAY_BASE_URL (default https://xentripay.com)
 */
import { config } from "dotenv";

config();

const base = (
  process.env.XENTRIPAY_API_BASE ||
  process.env.XENTRIPAY_BASE_URL ||
  "https://xentripay.com"
).replace(/\/$/, "");
const apiKey = process.env.XENTRIPAY_API_KEY?.trim();
const businessAccountId = Number(process.env.XENTRIPAY_BUSINESS_ACCOUNT_ID);
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");

if (!apiKey) {
  console.error("Missing XENTRIPAY_API_KEY");
  process.exit(1);
}
if (!Number.isFinite(businessAccountId)) {
  console.error("Missing or invalid XENTRIPAY_BUSINESS_ACCOUNT_ID");
  process.exit(1);
}
if (!siteUrl || siteUrl.includes("localhost")) {
  console.error("NEXT_PUBLIC_SITE_URL must be a public HTTPS URL (not localhost).");
  process.exit(1);
}

const url = `${siteUrl}/api/webhooks/xentripay`;
const events = [
  "COLLECTION_CREATED",
  "COLLECTION_PENDING",
  "COLLECTION_SUCCESSFUL",
  "COLLECTION_FAILED",
  "CHECKOUT_CREATED",
  "CHECKOUT_PENDING",
  "CHECKOUT_SUCCESSFUL",
  "CHECKOUT_FAILED",
];

const response = await fetch(`${base}/api/webhooks/set`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-XENTRIPAY-KEY": apiKey,
  },
  body: JSON.stringify({
    businessAccountId,
    url,
    events,
  }),
});

const text = await response.text();
console.log(response.status, text);

if (!response.ok) process.exit(1);

try {
  const data = JSON.parse(text);
  if (data.secret) {
    console.log("\nSave this secret to .env as XENTRIPAY_WEBHOOK_SECRET:");
    console.log(data.secret);
  }
} catch {
  // raw response already printed
}
