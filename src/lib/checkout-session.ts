const STORAGE_KEY = "rt_recent_checkout_departure_v1";
export const RECENT_CHECKOUT_TTL_MS = 24 * 60 * 60 * 1_000;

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
