export type SocialPlatform = "tiktok" | "instagram" | "facebook";

const PLATFORM_DOMAINS: Array<{ platform: SocialPlatform; domains: string[] }> = [
  { platform: "tiktok", domains: ["tiktok.com"] },
  { platform: "instagram", domains: ["instagram.com"] },
  { platform: "facebook", domains: ["facebook.com", "fb.watch", "fb.com"] },
];

function matchesDomain(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

/** Parse only real HTTP(S) social-video hosts; query-string lookalikes are rejected. */
export function parseSocialUrl(value: string): { url: string; platform: SocialPlatform } | null {
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (parsed.username || parsed.password) return null;

    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
    const match = PLATFORM_DOMAINS.find(({ domains }) =>
      domains.some((domain) => matchesDomain(hostname, domain)),
    );
    if (!match) return null;

    parsed.hash = "";
    return { url: parsed.toString(), platform: match.platform };
  } catch {
    return null;
  }
}
