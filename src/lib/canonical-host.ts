const CANONICAL_HOST = "reeltranscript.com";
const REDIRECT_HOSTS = new Set([
  "www.reeltranscript.com",
  "reeltranscript.wbo861496.workers.dev",
]);

type CanonicalRequest = {
  host?: string | null;
  urlProtocol: string;
  forwardedProtocol?: string | null;
  cloudflareVisitor?: string | null;
};

function visitorProtocol(value?: string | null): string | undefined {
  if (!value) return undefined;
  try {
    const parsed = JSON.parse(value) as { scheme?: unknown };
    return typeof parsed.scheme === "string" ? parsed.scheme.toLowerCase() : undefined;
  } catch {
    return undefined;
  }
}

export function needsCanonicalRedirect(request: CanonicalRequest): boolean {
  const host = request.host?.split(":", 1)[0]?.toLowerCase();
  if (!host) return false;
  if (REDIRECT_HOSTS.has(host)) return true;
  if (host !== CANONICAL_HOST) return false;
  const protocol =
    request.forwardedProtocol?.split(",", 1)[0]?.trim().toLowerCase() ||
    visitorProtocol(request.cloudflareVisitor) ||
    request.urlProtocol.replace(":", "").toLowerCase();
  return protocol === "http";
}

export { CANONICAL_HOST };
