const mode = process.env.CREEM_MODE === "prod" ? "prod" : "test";
const apiKey = process.env.CREEM_API_KEY;
if (!apiKey) {
  throw new Error("CREEM_API_KEY is required. Use a Test Mode key before Production.");
}

const baseUrl = mode === "prod" ? "https://api.creem.io" : "https://test-api.creem.io";
const contract = {
  name:
    mode === "test"
      ? "ReelTranscript 200-Minute Pack [TEST]"
      : "ReelTranscript 200-Minute Pack",
  description:
    "One-time, non-renewing pack with 200 transcription minutes for single-video work (up to 60 minutes per item). Billed per started minute. Credits are valid for 12 months; one translation and SRT/VTT export are included per credit-funded transcript. Unused packs may be eligible for a refund within 7 days under our Refund Policy.",
  price: 499,
  currency: "USD",
  billing_type: "onetime",
  tax_mode: "exclusive",
  tax_category: "saas",
  default_success_url: "https://reeltranscript.com/pro/success?purchase=credits_200",
};

async function creem(path, init = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "x-api-key": apiKey,
      ...init.headers,
    },
    signal: AbortSignal.timeout(15_000),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    throw new Error(`Creem ${path} failed with HTTP ${response.status}`);
  }
  return payload;
}

const listed = await creem("/v1/products/search?page_number=1&page_size=100");
const existing = Array.isArray(listed.items)
  ? listed.items.find(
      (product) =>
        product?.name === contract.name &&
        product?.price === contract.price &&
        product?.currency === contract.currency &&
        product?.billing_type === contract.billing_type &&
        product?.status === "active",
    )
  : null;

const product = existing
  ? existing
  : await creem("/v1/products", {
      method: "POST",
      body: JSON.stringify(contract),
    });

if (!product?.id || product.mode !== mode) {
  throw new Error("Creem returned a product that does not match the requested environment.");
}

console.log(
  JSON.stringify(
    {
      created: !existing,
      mode: product.mode,
      productId: product.id,
      name: product.name,
      price: product.price,
      currency: product.currency,
      billingType: product.billing_type,
      status: product.status,
    },
    null,
    2,
  ),
);
