// The earlier banner covered fewer vendors. Ask again before enabling the expanded scope.
export const consentKey = "rt_cookie_consent_v2";
export type Consent = "accepted" | "rejected";
let allowed = false;
export function mayMeasurePath(path: string) {
  return !/^\/(share|files|admin|api)(\/|$)/.test(path);
}
export function consentForPage() {
  if (!allowed || typeof window === "undefined") return false;
  return mayMeasurePath(window.location?.pathname ?? "/");
}
export function setOptionalAnalytics(enabled: boolean) {
  allowed = enabled;
}
export function readChoice(): Consent | null {
  try {
    const stored = window.localStorage.getItem(consentKey);
    if (stored === "accepted" || stored === "rejected") return stored;
    if (window.localStorage.getItem("rt_cookie_consent") === "rejected")
      return "rejected";
  } catch {}
  return null;
}
export function clearAnalyticsStorage() {
  try {
    for (const k of Object.keys(window.sessionStorage)) {
      if (
        k.startsWith("rt_event:") ||
        k === "rt_attribution" ||
        k.startsWith("_cl")
      )
        window.sessionStorage.removeItem(k);
    }
  } catch {}
  try {
    for (const k of ["_clck", "_clsk", "_cltk"])
      window.localStorage.removeItem(k);
  } catch {}
  let cookies: string;
  try {
    cookies = document.cookie;
  } catch {
    return;
  }
  for (const c of cookies.split(";")) {
    const name = c.split("=")[0].trim();
    if (!/^(_ga(_.*)?|_gid|_gat(_.*)?|_clck|_clsk|_gcl_.*)$/.test(name))
      continue;
    for (const domain of [
      "",
      "; Domain=" + window.location.hostname,
      "; Domain=reeltranscript.com",
    ]) {
      document.cookie = name + "=; Max-Age=0; Path=/" + domain;
    }
  }
}
