export function safeReturnTo(value: string | null, origin: string): string {
  if (!value) return "/";
  try {
    const base = new URL(origin);
    const target = new URL(value, base);
    if (target.origin !== base.origin) return "/";
    return `${target.pathname}${target.search}${target.hash}`.slice(0, 500);
  } catch {
    return "/";
  }
}
