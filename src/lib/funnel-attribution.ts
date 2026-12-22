export const TRAFFIC_CLASSES = ["natural", "release_qa", "synthetic"] as const;
export type TrafficClass = (typeof TRAFFIC_CLASSES)[number];

export const SOURCE_CLASSES = ["chatgpt", "google", "bing", "direct", "referral", "other"] as const;
export type SourceClass = (typeof SOURCE_CLASSES)[number];

export const LANDING_FAMILIES = [
  "home",
  "transcript",
  "script_extractor",
  "subtitle",
  "translator",
  "audio_extractor",
  "batch",
  "library",
  "account",
  "content",
  "utility",
  "other",
] as const;
export type LandingFamily = (typeof LANDING_FAMILIES)[number];

export type FunnelAttribution = {
  trafficClass: TrafficClass;
  sourceClass: SourceClass;
  landingFamily: LandingFamily;
};

export const FUNNEL_ATTRIBUTION_HEADER = "x-rt-funnel-attribution";

export function sourceClassFromEntry(source: unknown, medium?: unknown): SourceClass {
  const normalizedSource = typeof source === "string" ? source.toLowerCase() : "";
  const normalizedMedium = typeof medium === "string" ? medium.toLowerCase() : "";
  if (normalizedSource.includes("chatgpt") || normalizedSource.includes("openai")) return "chatgpt";
  if (normalizedSource.includes("google")) return "google";
  if (normalizedSource.includes("bing")) return "bing";
  if (normalizedSource === "direct" || normalizedMedium === "none") return "direct";
  if (normalizedMedium === "referral" || normalizedSource.includes(".")) return "referral";
  return "other";
}

export function landingFamilyFromPath(pathname: string): LandingFamily {
  if (pathname === "/") return "home";
  if (pathname === "/tiktok-caption-extractor") return "transcript";
  if (pathname === "/batch") return "batch";
  if (pathname === "/library") return "library";
  if (pathname === "/account") return "account";
  if (pathname === "/tiktok-script-extractor") return "script_extractor";
  if (pathname.includes("subtitle")) return "subtitle";
  if (pathname.includes("translat")) return "translator";
  if (pathname === "/tools/audio-extractor" || pathname === "/tools/video-to-mp3") {
    return "audio_extractor";
  }
  if (pathname.startsWith("/tools/")) return "utility";
  if (pathname.startsWith("/blog/") || pathname.startsWith("/use-cases/")) return "content";
  if (pathname.includes("transcript")) return "transcript";
  return "other";
}

export function parseFunnelAttribution(value: unknown): FunnelAttribution {
  const record = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const trafficClass = TRAFFIC_CLASSES.includes(record.trafficClass as TrafficClass)
    ? (record.trafficClass as TrafficClass)
    : "natural";
  const sourceClass = SOURCE_CLASSES.includes(record.sourceClass as SourceClass)
    ? (record.sourceClass as SourceClass)
    : "direct";
  const landingFamily = LANDING_FAMILIES.includes(record.landingFamily as LandingFamily)
    ? (record.landingFamily as LandingFamily)
    : "other";
  return { trafficClass, sourceClass, landingFamily };
}

export function serializeFunnelAttribution(value: FunnelAttribution): string {
  return `${value.trafficClass}.${value.sourceClass}.${value.landingFamily}`;
}

export function parseFunnelAttributionHeader(value: string | null): FunnelAttribution {
  const [trafficClass, sourceClass, landingFamily, overflow] = (value ?? "").split(".");
  if (overflow !== undefined) return parseFunnelAttribution(null);
  return parseFunnelAttribution({ trafficClass, sourceClass, landingFamily });
}
