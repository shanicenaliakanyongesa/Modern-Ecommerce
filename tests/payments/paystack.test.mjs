import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, test } from "node:test";
import {
  amountToSubunit,
  assertVerifiedPaystackTransaction,
  getPaystackConfig,
  initializePaystackTransaction,
  verifyPaystackTransaction,
  verifyPaystackWebhookSignature,
} from "../../backend/dist/payments/paystack.js";

const originalEnvironment = {
  PAYSTACK_BASE_URL: process.env.PAYSTACK_BASE_URL,
  PAYSTACK_CALLBACK_URL: process.env.PAYSTACK_CALLBACK_URL,
  PAYSTACK_SECRET_KEY: process.env.PAYSTACK_SECRET_KEY,
};
const originalFetch = globalThis.fetch;
const mockPaystackSecret = ["sk", "test", "a".repeat(32)].join("_");
const mockLivePaystackSecret = ["sk", "live", "fixture"].join("_");
const mockWebhookSecret = "mock-paystack-webhook-secret";

beforeEach(() => {
  process.env.PAYSTACK_BASE_URL = "https://api.paystack.co/v1";
  process.env.PAYSTACK_CALLBACK_URL = "http://localhost:5173/payment/callback";
  process.env.PAYSTACK_SECRET_KEY = mockPaystackSecret;
});

afterEach(() => {
  for (const [key, value] of Object.entries(originalEnvironment)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  globalThis.fetch = originalFetch;
});

test("converts KES to cents without accepting unsafe precision", () => {
  assert.equal(amountToSubunit(750), 75000);
  assert.equal(amountToSubunit(12.34), 1234);
  assert.throws(() => amountToSubunit(0), /positive KES amount/);
  assert.throws(() => amountToSubunit(1.005), /at most two decimal places/);
  assert.throws(() => amountToSubunit(Number.MAX_SAFE_INTEGER), /at most two decimal places/);
});

test("initializes hosted checkout using account-configured channels", async () => {
  let observedUrl;
  let observedRequest;
  globalThis.fetch = async (url, init) => {
    observedUrl = String(url);
    observedRequest = init;
    return Response.json({
      status: true,
      data: {
        authorization_url: "https://checkout.paystack.com/test-access-code",
        access_code: "test-access-code",
        reference: "shopsmart-test-reference",
      },
    });
  };

  const result = await initializePaystackTransaction({
    email: "customer@example.invalid",
    amountMinor: 123450,
    reference: "shopsmart-test-reference",
    orderId: "order-id",
    orderNumber: "SS-test",
  });
  const requestBody = JSON.parse(observedRequest.body);

  assert.equal(observedUrl, "https://api.paystack.co/v1/transaction/initialize");
  assert.equal(observedRequest.method, "POST");
  assert.equal(
    new Headers(observedRequest.headers).get("Authorization"),
    `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
  );
  assert.equal(requestBody.amount, "123450");
  assert.equal(requestBody.currency, "KES");
  assert.equal(requestBody.channels, undefined);
  assert.equal(
    requestBody.callback_url,
    "http://localhost:5173/payment/callback",
  );
  assert.equal(result.reference, "shopsmart-test-reference");
  assert.equal(
    result.authorizationUrl,
    "https://checkout.paystack.com/test-access-code",
  );
});

test("accepts verified card, mobile money, and bank transfer transactions", () => {
  for (const channel of ["card", "mobile_money", "bank_transfer"]) {
    assert.doesNotThrow(() =>
      assertVerifiedPaystackTransaction(
        {
          id: 123,
          domain: "test",
          status: "success",
          reference: "shopsmart-verify",
          amount: 12500,
          currency: "KES",
          channel,
          customer: { email: "customer@example.com" },
        },
        {
          reference: "shopsmart-verify",
          amountMinor: 12500,
          currency: "KES",
        },
        "customer@example.com",
      ),
    );
  }

  assert.throws(
    () =>
      assertVerifiedPaystackTransaction(
        {
          id: 123,
          domain: "test",
          status: "success",
          reference: "shopsmart-verify",
          amount: 12500,
          currency: "KES",
          channel: "mobile_money",
        },
        {
          reference: "shopsmart-verify",
          amountMinor: 12501,
          currency: "KES",
        },
        "customer@example.com",
      ),
    /does not match this order/,
  );
});

test("verifies through the configured Paystack base URL", async () => {
  let observedUrl;
  globalThis.fetch = async (url) => {
    observedUrl = String(url);
    return Response.json({
      status: true,
      data: {
        id: 123,
        domain: "test",
        status: "success",
        reference: "shopsmart-verify",
        amount: 12500,
        currency: "KES",
      },
    });
  };

  const transaction = await verifyPaystackTransaction("shopsmart-verify");

  assert.equal(
    observedUrl,
    "https://api.paystack.co/v1/transaction/verify/shopsmart-verify",
  );
  assert.equal(transaction.reference, "shopsmart-verify");
  assert.equal(transaction.amount, 12500);
});

test("rejects live keys and non-HTTPS Paystack API URLs", () => {
  process.env.PAYSTACK_SECRET_KEY = mockLivePaystackSecret;
  assert.throws(() => getPaystackConfig(), /test secret/);

  process.env.PAYSTACK_SECRET_KEY = mockPaystackSecret;
  process.env.PAYSTACK_BASE_URL = "http://api.paystack.co";
  assert.throws(() => getPaystackConfig(), /HTTPS URL/);
});

test("verifies timestamped Paystack-Signature and legacy signatures", () => {
  const rawBody = Buffer.from('{"event":"charge.success"}');
  const webhookSecret = mockWebhookSecret;
  const timestamp = "1764780000";
  const timestampedSignature = createHmac("sha512", webhookSecret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest("hex");
  const legacySignature = createHmac(
    "sha512",
    process.env.PAYSTACK_SECRET_KEY,
  )
    .update(rawBody)
    .digest("hex");

  assert.equal(
    verifyPaystackWebhookSignature(
      rawBody,
      `t=${timestamp},v1=whk_test:${timestampedSignature}`,
      undefined,
      webhookSecret,
      process.env.PAYSTACK_SECRET_KEY,
      Number(timestamp),
    ),
    true,
  );
  assert.equal(
    verifyPaystackWebhookSignature(
      rawBody,
      `t=${timestamp},v1=whk_test:${timestampedSignature}`,
      undefined,
      webhookSecret,
      process.env.PAYSTACK_SECRET_KEY,
      Number(timestamp) + 301,
    ),
    false,
  );
  assert.equal(
    verifyPaystackWebhookSignature(
      rawBody,
      undefined,
      legacySignature,
      undefined,
      process.env.PAYSTACK_SECRET_KEY,
    ),
    true,
  );
  assert.equal(
    verifyPaystackWebhookSignature(
      rawBody,
      undefined,
      "00",
      undefined,
      process.env.PAYSTACK_SECRET_KEY,
    ),
    false,
  );
});
