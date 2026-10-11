const STORAGE_KEY = "rt_recent_checkout_departure_v1";
const CHECKOUT_HINT_KEY = "rt_pending_creem_checkout_v1";
export const RECENT_CHECKOUT_TTL_MS = 24 * 60 * 60 * 1_000;
type CheckoutHintPlan = "monthly" | "annual" | "credits_200";

type CheckoutHint = {
  version: 1;
  createdAt: number;
  checkoutId: string;
  plan: CheckoutHintPlan;
};

export function parsePendingCreemCheckout(
  raw: string,
  expectedPlan?: CheckoutHintPlan,
  now = Date.now(),
): CheckoutHint | null {
  try {
    const value = JSON.parse(raw) as Partial<CheckoutHint>;
    if (
      value.version !== 1 ||
      typeof value.createdAt !== "number" ||
      now - value.createdAt < 0 ||
      now - value.createdAt > RECENT_CHECKOUT_TTL_MS ||
      typeof value.checkoutId !== "string" ||
      !/^[A-Za-z0-9_-]{6,128}$/.test(value.checkoutId) ||
      (value.plan !== "monthly" && value.plan !== "annual" && value.plan !== "credits_200") ||
      (expectedPlan !== undefined && value.plan !== expectedPlan)
    ) return null;
    return value as CheckoutHint;
  } catch {
    return null;
  }
}

export function rememberPendingCreemCheckout(checkoutId: string, plan: CheckoutHintPlan): void {
  if (typeof window === "undefined") return;
  try {
    const hint = { version: 1, createdAt: Date.now(), checkoutId, plan };
    if (!parsePendingCreemCheckout(JSON.stringify(hint), plan)) return;
    window.sessionStorage.setItem(CHECKOUT_HINT_KEY, JSON.stringify(hint));
  } catch {
    // A missing browser hint cannot grant access; Creem webhook remains authoritative.
  }
}

export function loadPendingCreemCheckout(expectedPlan: CheckoutHintPlan): CheckoutHint | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_HINT_KEY);
    if (!raw) return null;
    const hint = parsePendingCreemCheckout(raw, expectedPlan);
    if (!hint) window.sessionStorage.removeItem(CHECKOUT_HINT_KEY);
    return hint;
  } catch {
    return null;
  }
}

export function clearPendingCreemCheckout(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(CHECKOUT_HINT_KEY);
  } catch {
    // Clearing a browser hint must never affect billing state.
  }
}

export function isConfirmedPurchaseReconcile(
  responseOk: boolean,
  payload: { reconciled?: boolean; reconciledPlan?: string | null } | null,
  expectedPlan: CheckoutHintPlan,
): boolean {
  return responseOk && payload?.reconciled === true && payload.reconciledPlan === expectedPlan;
}

export function parseRecentCheckoutDeparture(raw: string, now = Date.now()): boolean {
  const departedAt = Number(raw);
  return (
    Number.isFinite(departedAt) &&
    departedAt > 0 &&
    now - departedAt >= 0 &&
    now - departedAt <= RECENT_CHECKOUT_TTL_MS
  );
}

export function markRecentCheckoutDeparture(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // Recovery also has a server-side 24-hour fallback.
  }
}

export function hasRecentCheckoutDeparture(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const valid = parseRecentCheckoutDeparture(raw);
    if (!valid) window.sessionStorage.removeItem(STORAGE_KEY);
    return valid;
  } catch {
    return false;
  }
}

export function clearRecentCheckoutDeparture(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Clearing the recovery hint must never affect billing state.
  }
}
