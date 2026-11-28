#!/usr/bin/env node

import { writeFileSync } from "node:fs";

const origin = (process.argv[2] || "https://reeltranscript.com").replace(/\/$/, "");
const out = process.argv[3] || "operations/seo/2026-08-01-production-route-audit.csv";
const probes = [
  "/tiktok-transcript-generator",
  "/instagram-transcript-generator",
  "/account",
  "/library",
  "/batch",
  "/pro/success",
];
const redirects = [
  "/tiktok-to-text",
  "/tiktok-audio-to-text",
  "/tiktok-transcript-for-creators",
  "/tiktok-transcript-for-research",
  "/blog/tiktok-script-extractor",
  "/instagram",
  "/reel-transcript",
  "/transcribe-instagram-video",
  "/facebook",
  "/compare/reeltranscript-vs-tokscript",
];

const strip = (value = "") =>
  value
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
const attr = (html, rel) => {
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  const tag = tags.find((value) => new RegExp(`rel=["'][^"']*${rel}`, "i").test(value));
  return tag?.match(/href=["']([^"']+)/i)?.[1] || "";
};
const meta = (html, name) => {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  const tag = tags.find((value) => new RegExp(`(?:name|property)=["']${name}["']`, "i").test(value));
  return tag?.match(/content=["']([^"']*)/i)?.[1] || "";
};
const csv = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

async function fetchWithRetry(url, init = {}) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
    }
  }
  throw lastError;
}

const sitemapResponse = await fetchWithRetry(`${origin}/sitemap.xml`);
if (!sitemapResponse.ok) throw new Error(`sitemap HTTP ${sitemapResponse.status}`);
const sitemapXml = await sitemapResponse.text();
const sitemapUrls = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
const sitemapSet = new Set(sitemapUrls);
const routeUrls = [...new Set([...sitemapUrls, ...probes.map((path) => `${origin}${path}`)])];

const rows = [];
for (const url of routeUrls) {
  const response = await fetchWithRetry(url, { redirect: "follow" });
  const html = await response.text();
  const titles = html.match(/<title[^>]*>([\s\S]*?)<\/title>/gi) || [];
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((match) => strip(match[1]));
  const canonical = attr(html, "canonical");
  const robots = meta(html, "robots") || "index,follow(default)";
  const schemas = [];
  for (const match of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const value = JSON.parse(match[1]);
      const values = value?.["@graph"] || [value];
      for (const entry of values) if (entry?.["@type"]) schemas.push(entry["@type"]);
    } catch {
      schemas.push("INVALID_JSON_LD");
    }
  }
  const path = new URL(url).pathname;
  const indexable = !/noindex/i.test(robots);
  const expectedCanonical = `${origin}${path === "/" ? "" : path}`;
  const issues = [];
  if (response.status !== 200) issues.push(`HTTP_${response.status}`);
  if (titles.length !== 1) issues.push(`TITLE_COUNT_${titles.length}`);
  if (h1s.length !== 1) issues.push(`H1_COUNT_${h1s.length}`);
  if (canonical !== expectedCanonical) issues.push("CANONICAL_MISMATCH");
  if (sitemapSet.has(url) && !indexable) issues.push("NOINDEX_IN_SITEMAP");
  if (!sitemapSet.has(url) && indexable && probes.includes(path)) issues.push("INDEXABLE_OUTSIDE_SITEMAP");
  if (schemas.includes("INVALID_JSON_LD")) issues.push("INVALID_JSON_LD");
  rows.push({
    kind: sitemapSet.has(url) ? "sitemap" : "probe",
    path,
    status: response.status,
    indexable,
    inSitemap: sitemapSet.has(url),
    canonical,
    title: strip(titles[0] || ""),
    h1: h1s.join(" | "),
    h1Count: h1s.length,
    schemas: schemas.join("|"),
    issues: issues.join("|"),
  });
}

for (const path of redirects) {
  const response = await fetchWithRetry(`${origin}${path}`, { redirect: "manual" });
  const location = response.headers.get("location") || "";
  rows.push({
    kind: "redirect",
    path,
    status: response.status,
    indexable: false,
    inSitemap: false,
    canonical: location,
    title: "",
    h1: "",
    h1Count: 0,
    schemas: "",
    issues: [301, 308].includes(response.status) && location ? "" : "REDIRECT_INVALID",
  });
}

const headers = [
  "kind", "path", "status", "indexable", "in_sitemap", "canonical_or_location",
  "title", "h1", "h1_count", "schema_types", "issues",
];
const output = [
  headers.join(","),
  ...rows.map((row) =>
    [row.kind, row.path, row.status, row.indexable, row.inSitemap, row.canonical, row.title, row.h1, row.h1Count, row.schemas, row.issues]
      .map(csv)
      .join(","),
  ),
].join("\n");
writeFileSync(out, output, "utf8");
console.log(JSON.stringify({ origin, sitemapCount: sitemapUrls.length, audited: rows.length, issues: rows.filter((row) => row.issues).map((row) => ({ path: row.path, issues: row.issues })) }, null, 2));
