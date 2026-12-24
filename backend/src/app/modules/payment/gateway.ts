import { randomBytes } from "node:crypto";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { AppError } from "../../errors/AppError.js";

export const gatewayProvider = "SSLCommerz";

const sandboxUrl = "https://sandbox.sslcommerz.com";
const currency = "BDT";

type GatewayOrder = {
  bookingId: string;
  amount: number;
  customer: { name: string; email: string; phone: string };
};

export type GatewayPayment = {
  bookingId: string;
  transactionId: string;
  amount: number;
  isRisky: boolean;
};

const sessionResponse = z.object({
  status: z.literal("SUCCESS"),
  GatewayPageURL: z.url(),
});

const validationResponse = z.object({
  status: z.enum(["VALID", "VALIDATED"]),
  tran_id: z.string().min(1).max(255),
  amount: z.coerce.number().int().positive(),
  currency_type: z.literal(currency),
  // The booking ID that was sent when the payment started.
  value_a: z.uuid(),
  risk_level: z.coerce.string(),
});

function getConfig() {
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD?.trim();
  if (!storeId || !storePassword) {
    return null;
  }
  return { storeId, storePassword, apiUrl: process.env.SSLCOMMERZ_API_URL?.trim() || sandboxUrl };
}

export function isGatewayAvailable(): boolean {
  return getConfig() !== null;
}

function requireConfig() {
  const config = getConfig();
  if (!config) {
    throw new AppError(StatusCodes.SERVICE_UNAVAILABLE, "GATEWAY_UNAVAILABLE", "Online payment is unavailable.");
  }
  return config;
}

async function requestJson(url: URL, options: RequestInit = {}): Promise<unknown> {
  try {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(20_000) });
    return await response.json();
  } catch (error) {
    console.error("SSLCommerz request failed:", error instanceof Error ? error.name : "UnknownError");
    throw new AppError(StatusCodes.BAD_GATEWAY, "GATEWAY_ERROR", "The payment service did not answer. Try again.");
  }
}

// Returns the address of the SSLCommerz page where the customer pays.
export async function createGatewaySession({ bookingId, amount, customer }: GatewayOrder): Promise<string> {
  const { storeId, storePassword, apiUrl } = requireConfig();
  const backendUrl = process.env.BACKEND_URL?.trim() || `http://localhost:${process.env.PORT ?? "5000"}`;
  const getCallback = (path: string) => new URL(`/api/v1/payments/gateway/${path}`, backendUrl).href;

  const response = await requestJson(new URL("/gwprocess/v4/api.php", apiUrl), {
    method: "POST",
    body: new URLSearchParams({
      store_id: storeId,
      store_passwd: storePassword,
      total_amount: String(amount),
      currency,
      tran_id: `AS${randomBytes(10).toString("hex").toUpperCase()}`,
      success_url: getCallback("return/success"),
      fail_url: getCallback("return/failed"),
      cancel_url: getCallback("return/cancelled"),
      ipn_url: getCallback("ipn"),
      cus_name: customer.name.slice(0, 50),
      cus_email: customer.email.slice(0, 50),
      cus_phone: customer.phone,
      cus_add1: "Bangladesh",
      cus_city: "Dhaka",
      cus_postcode: "1000",
      cus_country: "Bangladesh",
      shipping_method: "NO",
      product_name: "Turf booking",
      product_category: "Sports",
      product_profile: "non-physical-goods",
      value_a: bookingId,
    }),
  });

  const session = sessionResponse.safeParse(response);
  if (!session.success) {
    const reason = z.object({ failedreason: z.string() }).safeParse(response);
    console.error("SSLCommerz refused a payment session:", reason.success ? reason.data.failedreason : "no reason");
    throw new AppError(StatusCodes.BAD_GATEWAY, "GATEWAY_ERROR", "The payment could not be started. Try again.");
  }
  return session.data.GatewayPageURL;
}

export function readValidation(response: unknown): GatewayPayment | null {
  const result = validationResponse.safeParse(response);
  if (!result.success) {
    return null;
  }
  const { value_a, tran_id, amount, risk_level } = result.data;
  return { bookingId: value_a, transactionId: tran_id, amount, isRisky: risk_level !== "0" };
}

// The return page comes from the customer's browser, so only SSLCommerz can say whether the money arrived.
export async function validateGatewayPayment(validationId: string): Promise<GatewayPayment> {
  const { storeId, storePassword, apiUrl } = requireConfig();
  const url = new URL("/validator/api/validationserverAPI.php", apiUrl);
  url.search = new URLSearchParams({
    val_id: validationId,
    store_id: storeId,
    store_passwd: storePassword,
    format: "json",
  }).toString();

  const payment = readValidation(await requestJson(url));
  if (!payment) {
    throw new AppError(StatusCodes.BAD_REQUEST, "PAYMENT_NOT_VALID", "SSLCommerz did not confirm this payment.");
  }
  return payment;
}
