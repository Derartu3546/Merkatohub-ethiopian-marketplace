import { createHmac, timingSafeEqual } from "node:crypto";

const CHAPA_BASE_URL = (
  process.env.CHAPA_BASE_URL ?? "https://api.chapa.co/v1"
).replace(/\/+$/, "");

function getSecretKey(): string {
  const key = process.env.CHAPA_SECRET_KEY?.trim();

  if (!key) {
    throw new Error("CHAPA_SECRET_KEY_MISSING");
  }

  return key;
}

export type ChapaInitializeInput = {
  amount: string;
  currency: string;
  email: string;
  firstName: string;
  lastName: string;
  txRef: string;
  callbackUrl: string;
  returnUrl: string;
};

type ChapaInitializeResponse = {
  status?: string;
  message?: string;
  data?: {
    checkout_url?: string;
    ref_id?: string;
  };
};

export async function initializeChapaPayment(
  input: ChapaInitializeInput,
): Promise<{ checkoutUrl: string; reference: string | null }> {
  const secretKey = getSecretKey();

 const email =
  typeof input.email === "string"
    ? input.email.trim().toLowerCase()
    : "";

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error("INVALID_BUYER_EMAIL");
}

  if (!input.txRef || input.txRef.length > 50) {
    throw new Error("INVALID_TRANSACTION_REFERENCE");
  }

  const amount = Number(input.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("INVALID_PAYMENT_AMOUNT");
  }

  if (input.currency !== "ETB") {
    throw new Error("UNSUPPORTED_CURRENCY");
  }

  const response = await fetch(
    `${CHAPA_BASE_URL}/transaction/initialize`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        amount: input.amount,
        currency: input.currency,
        email,
        first_name: input.firstName.trim() || "Customer",
        last_name: input.lastName.trim() || "Customer",
        tx_ref: input.txRef,
        callback_url: input.callbackUrl,
        return_url: input.returnUrl,
      }),
      signal: AbortSignal.timeout(20000),
    },
  );

  const responseText = await response.text();

  let result: unknown;

  try {
    result = JSON.parse(responseText);
  } catch {
    console.error("Chapa returned a non-JSON response:", {
      httpStatus: response.status,
      responsePreview: responseText.slice(0, 300),
    });

    throw new Error(`CHAPA_HTTP_${response.status}_NON_JSON`);
  }

  const payload =
    result && typeof result === "object"
      ? (result as ChapaInitializeResponse)
      : null;

  if (!response.ok) {
    console.error("Chapa rejected payment initialization:", {
      httpStatus: response.status,
      message: payload?.message ?? "No message returned",
      status: payload?.status ?? "unknown",
    });

    throw new Error(`CHAPA_HTTP_${response.status}`);
  }

  if (
    !payload ||
    payload.status !== "success" ||
    !payload.data?.checkout_url ||
    !payload.data.checkout_url.startsWith("https://")
  ) {
    console.error("Unexpected Chapa initialization response:", {
      httpStatus: response.status,
      status: payload?.status ?? "missing",
      message: payload?.message ?? "No message returned",
      hasCheckoutUrl: Boolean(payload?.data?.checkout_url),
    });

    throw new Error("CHAPA_INVALID_INITIALIZATION_RESPONSE");
  }

  return {
    checkoutUrl: payload.data.checkout_url,
    reference: payload.data.ref_id ?? null,
  };
}

export type ChapaVerification = {
  txRef: string;
  status: string;
  amount: string;
  currency: string;
  reference: string | null;
};

type ChapaVerificationResponse = {
  status?: string;
  message?: string;
  data?: {
    tx_ref?: string;
    status?: string;
    amount?: string | number;
    currency?: string;
    reference?: string;
  };
};

export async function verifyChapaPayment(
  txRef: string,
): Promise<ChapaVerification> {
  const response = await fetch(
    `${CHAPA_BASE_URL}/transaction/verify/${encodeURIComponent(txRef)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${getSecretKey()}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(20000),
    },
  );

  const responseText = await response.text();

  let result: unknown;

  try {
    result = JSON.parse(responseText);
  } catch {
    console.error("Chapa verification returned non-JSON:", {
      httpStatus: response.status,
      responsePreview: responseText.slice(0, 300),
    });

    throw new Error(`CHAPA_VERIFY_HTTP_${response.status}_NON_JSON`);
  }

  const payload =
    result && typeof result === "object"
      ? (result as ChapaVerificationResponse)
      : null;

  if (!response.ok || !payload?.data) {
    console.error("Chapa verification failed:", {
      httpStatus: response.status,
      message: payload?.message ?? "No message returned",
      status: payload?.status ?? "unknown",
    });

    throw new Error(`CHAPA_VERIFICATION_HTTP_${response.status}`);
  }

  return {
    txRef: payload.data.tx_ref ?? "",
    status: payload.data.status ?? "",
    amount: String(payload.data.amount ?? ""),
    currency: payload.data.currency ?? "",
    reference: payload.data.reference ?? null,
  };
}

/**
 * Checks an HMAC-SHA256 signature against the original raw request body.
 *
 * IMPORTANT: Confirm the exact signature algorithm and header format
 * against Chapa's current webhook documentation before production use.
 */
export function verifyChapaWebhookSignature(
  rawBody: Buffer,
  signature: string | undefined,
): boolean {
  const secret = process.env.CHAPA_WEBHOOK_SECRET;

  if (!secret || !signature || !rawBody) {
    return false;
  }

  const normalizedSignature = signature.trim().toLowerCase();

  if (!/^[a-f0-9]{64}$/.test(normalizedSignature)) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(rawBody)
    .digest();

  const received = Buffer.from(normalizedSignature, "hex");

  return (
    received.length === expected.length &&
    timingSafeEqual(received, expected)
  );
}