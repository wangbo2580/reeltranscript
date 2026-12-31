import { cleanTikTokLink } from "./tiktok-check";
import { inspectReel } from "./instagram";
import { parseSocialUrl } from "./media-url";
import type { Estimate } from "./client-job";

export function sourceLink(line: string) {
  const raw = line.trim();
  const direct = cleanTikTokLink(raw);
  if (direct) return direct.replace(/^https:\/\/(?:m\.)?tiktok\.com\//, "https://www.tiktok.com/").replace(/\/$/, "");
  const reel = inspectReel(raw).url;
  if (reel && !/\s/.test(raw)) return reel;
  const parsed = parseSocialUrl(raw);
  if (!parsed || /\s|\\/.test(raw)) return "";
  const url = new URL(parsed.url);
  for (const key of Array.from(url.searchParams.keys()))
    if (/^(utm_|fbclid$|igsh$)/i.test(key)) url.searchParams.delete(key);
  return url.href;
}

export function sourceKey(url: string) {
  return url.match(/^https:\/\/www\.tiktok\.com\/@[\w.]+\/video\/(\d+)$/)?.[1] ?? url;
}

export function selectBatch(input: string, excluded: number[]) {
  const seen = new Map<string, number>();
  const lines = input.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map((raw, i) => {
    const url = sourceLink(raw);
    const key = sourceKey(url);
    const duplicate = seen.get(key);
    if (url && duplicate === undefined && !excluded.includes(i)) seen.set(key, i);
    return { raw, url, i, duplicate };
  });
  return { lines, planned: lines.filter(r => r.url && r.duplicate === undefined && !excluded.includes(r.i)) };
}

// Restrict local exports to direct video addresses. Never export fallback
// URL query strings or infer a destination by following short redirects.
export function cleanList(planned: ReturnType<typeof selectBatch>["planned"]) {
  return planned.flatMap(({ url }) =>
    /^https:\/\/www\.tiktok\.com\/@[\w.]+\/video\/\d+$/.test(url) ||
    /^https:\/\/www\.instagram\.com\/reel\/[\w-]+\/$/.test(url) ? [url] : []
  );
}

export function costLabel(row: Estimate["rows"][number]) {
  const time = row.seconds ? Math.floor(row.seconds / 60) + ":" + String(row.seconds % 60).padStart(2,"0") + " · " : "";
  switch (row.state) {
    case "confirm_credits": return time + row.minutes + " pack min · confirm";
    case "insufficient": return time + "Need " + row.minutes + " pack min · skipped";
    case "duration_required": return "Unknown duration · skipped";
    case "unchanged": return "Keep as is · no new job";
    case "reuse": return "Reuse · no new job";
    case "free": return time + "Free · 1 use";
    case "pro": return time + "Pro · included";
    default: return time + row.state.replaceAll("_"," ") + " · skipped";
  }
}
