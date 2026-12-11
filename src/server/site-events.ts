import type { getEnv } from "@/server/env";

// The recorder types env off the Worker runtime bindings handed to routes by
// getEnv(), so it stays coupled to the deployed D1 binding (DB) without
// re-declaring them here.
type SiteEventEnv = ReturnType<typeof getEnv>;

// First-party site measurement (shipsite_events in D1). This module is the
// single write path for the site's event record: the route in
// src/app/api/_site/events and all server-side reporting go through it.
// Events are reported at the moment each action happens — never on page load —
// and rows never store URLs, transcripts, user ids, emails, or raw IPs.

// Key events from the operating plan (read_plan("owner-accounts.md")
// "Events"), plus page_view. Wire each through recordSiteEventSafely exactly
// where the action completes; page_view is reported on first meaningful view,
// not on every page load.
export const SITE_EVENT_NAMES = [
  "page_view",
  "transcribe_started",
  "transcribe_completed",
  "translation_completed",
  "export_clicked",
  "signup_completed",
  "checkout_started",
  "checkout_completed",
  "feedback_submitted",
] as const;
export type SiteEventName = (typeof SITE_EVENT_NAMES)[number];

const MAX_PROPS_JSON_CHARS = 2_000;
const MAX_ANALYTICS_TAGS = 8;
const MAX_TAG_CHARS = 64;
// Row contract from the Events plan: name matches ^[a-z][a-z0-9_]{1,39}$.
const EVENT_NAME_PATTERN = /^[a-z][a-z0-9_]{1,39}$/;

export type SiteEventInput = {
  name: string;
  path: string;
  propsJson: string | null;
  /**
   * The visit's id exactly as the page sent it (16 lowercase hex), present
   * only when the site measures by session after consent; absent otherwise,
   * so the row's sid column stays NULL for anonymous counts.
   */
  sid?: string;
};

export type SiteEventParseResult =
  | { ok: true; value: SiteEventInput }
  | { ok: false; error: string };

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function cleanPath(value: unknown): string {
  if (typeof value !== "string") return "/";
  const path = value.trim().split(/[?#]/, 1)[0];
  return path.startsWith("/") && !path.startsWith("//") ? path.slice(0, 180) || "/" : "/";
}

/** Shipsite release/traffic tags ride along on every event as props.analyticsTags. */
function cleanAnalyticsTags(value: readonly unknown[]): string[] {
  const tags: string[] = [];
  for (const tag of value) {
    if (typeof tag !== "string") continue;
    const cleaned = tag.trim().slice(0, MAX_TAG_CHARS);
    if (cleaned) tags.push(cleaned);
    if (tags.length >= MAX_ANALYTICS_TAGS) break;
  }
  return tags;
}

export function parseSiteEventInput(input: unknown): SiteEventParseResult {
  const body = record(input);
  if (!body) return { ok: false, error: "Invalid site event payload." };

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!EVENT_NAME_PATTERN.test(name)) {
    return { ok: false, error: "Event name must be snake_case (a-z, 0-9, underscore)." };
  }

  let props: Record<string, unknown> = {};
  if (body.props !== undefined && body.props !== null) {
    const parsedProps = record(body.props);
    if (!parsedProps) return { ok: false, error: "Event props must be an object." };
    props = parsedProps;
  }

  if (body.analyticsTags !== undefined && body.analyticsTags !== null) {
    if (!Array.isArray(body.analyticsTags)) {
      return { ok: false, error: "analyticsTags must be an array of strings." };
    }
    const tags = cleanAnalyticsTags(body.analyticsTags);
    if (tags.length) props = { ...props, analyticsTags: tags };
  }

  let propsJson: string | null = null;
  if (Object.keys(props).length) {
    propsJson = JSON.stringify(props);
    if (propsJson.length > MAX_PROPS_JSON_CHARS) {
      return { ok: false, error: "Event props are too large." };
    }
  }

  // sid rides along only when it is exactly the plan's visit-id shape
  // (16 lowercase hex characters); anything else is dropped, never stored.
  const sid =
    typeof body.sid === "string" && /^[0-9a-f]{16}$/.test(body.sid)
      ? body.sid
      : undefined;

  return {
    ok: true,
    value: {
      name,
      path: cleanPath(body.path),
      propsJson,
      ...(sid ? { sid } : {}),
    },
  };
}

/**
 * Payment events are the Worker's alone: the billing routes and the payment
 * webhook write them straight into shipsite_events (never via the browser
 * route, which refuses the names). Their rows carry 'evs_' + 16 hex ids so
 * Shipsite counts payments only from provider-confirmed writes; every
 * browser-reported row keeps the 'evt_' prefix.
 */
export const SERVER_ONLY_EVENT_NAMES: ReadonlySet<string> = new Set([
  "purchase",
  "refund",
  "checkout_started",
  "checkout_completed",
]);

/** 'evt_'/'evs_' + 16 lowercase hex chars, exactly as the shipsite_events schema expects. */
function newEventId(prefix: "evt_" | "evs_"): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const byte of bytes) hex += byte.toString(16).padStart(2, "0");
  return `${prefix}${hex}`;
}

/** Single write path: stamps occurred_at and inserts one shipsite_events row. */
export async function recordSiteEvent(env: SiteEventEnv, event: SiteEventInput): Promise<string> {
  const id = newEventId(SERVER_ONLY_EVENT_NAMES.has(event.name) ? "evs_" : "evt_");
  const occurredAt = new Date().toISOString();
  // The sid column lands via migrations/0013_site_events_fix.sql; rows carry it
  // only when the page sent a visit id at all, else it stays NULL.
  if (event.sid) {
    await env.DB.prepare(
      `INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
    )
      .bind(id, event.name, event.path, event.propsJson, occurredAt, event.sid)
      .run();
  } else {
    await env.DB.prepare(
      `INSERT INTO shipsite_events (id, name, path, props, occurred_at)
       VALUES (?1, ?2, ?3, ?4, ?5)`,
    )
      .bind(id, event.name, event.path, event.propsJson, occurredAt)
      .run();
  }
  return id;
}

/** Fire-and-forget reporting from server code paths; never fails the user flow. */
export async function recordSiteEventSafely(env: SiteEventEnv, event: SiteEventInput): Promise<void> {
  try {
    await recordSiteEvent(env, event);
  } catch (error) {
    console.error(`site event ${event.name} failed`, error);
  }
}

// --- Per-visitor flood control --------------------------------------------

// Endpoint rate limiting from the Events plan, kept in isolate memory only:
// nothing about the visitor — not even a hash — is ever written to D1. It is
// best-effort per isolate, which is enough to stop a runaway page or script
// without touching a real visitor's handful of events per minute.
const RATE_WINDOW_MS = 60_000;
const RATE_WINDOW_MAX_EVENTS = 120;
const RATE_BUCKETS_MAX = 5_000;

const rateBuckets = new Map<number, number[]>();

// The identity is folded into a 32-bit FNV-1a bucket key so neither QA visit
// ids nor client IPs sit in memory verbatim.
function rateBucketKey(identity: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < identity.length; i += 1) {
    hash ^= identity.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Sliding-window limiter: true once this visitor has reported
 * RATE_WINDOW_MAX_EVENTS within the last minute. `identity` is the QA probe's
 * x-shipsite-qa-visit header when present, else the edge client IP; an empty
 * identity is never limited.
 */
export function siteEventRateLimited(identity: string, now: number = Date.now()): boolean {
  if (!identity) return false;
  const key = rateBucketKey(identity);
  const windowStart = now - RATE_WINDOW_MS;
  const stamps = (rateBuckets.get(key) ?? []).filter((stamp) => stamp > windowStart);
  if (stamps.length >= RATE_WINDOW_MAX_EVENTS) {
    rateBuckets.set(key, stamps);
    return true;
  }
  stamps.push(now);
  rateBuckets.set(key, stamps);
  if (rateBuckets.size > RATE_BUCKETS_MAX) {
    // Map iteration is insertion-ordered, so the first key is the stalest.
    const stalest = rateBuckets.keys().next();
    if (!stalest.done) rateBuckets.delete(stalest.value);
  }
  return false;
}

// --- Retention: rows older than 90 days are deleted ------------------------

const RETENTION_DAYS = 90;
const PRUNE_SAMPLE_RATE = 0.05;

/**
 * Lazy retention from the Events plan: measurement rows older than 90 days
 * are deleted. Samples itself to roughly every 20th report so no schedule is
 * needed, and swallows its own errors — pruning can never fail a report.
 */
export async function pruneOldSiteEvents(env: SiteEventEnv): Promise<void> {
  if (Math.random() >= PRUNE_SAMPLE_RATE) return;
  try {
    const cutoff = new Date(
      Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000,
    ).toISOString();
    await env.DB.prepare(`DELETE FROM shipsite_events WHERE occurred_at < ?1`)
      .bind(cutoff)
      .run();
  } catch (error) {
    console.error("site event retention prune failed", error);
  }
}

// --- Panel read path: recent rows ------------------------------------------

type StoredSiteEventRow = {
  id: string;
  name: string;
  path: string;
  props: string | null;
  occurred_at: string;
  sid: string | null;
};

export type StoredSiteEvent = {
  id: string;
  name: string;
  path: string;
  props: Record<string, unknown> | null;
  occurredAt: string;
  sid: string | null;
};

export type RecentSiteEventsOptions = {
  limit: number;
  name?: string;
};

const MAX_RECENT_EVENTS = 200;
const DEFAULT_RECENT_EVENTS = 50;

/** Props arrive as the stored bounded JSON string; parse defensively. */
function parseStoredProps(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * The owner's panel feed: the most recent shipsite_events rows, newest first,
 * optionally filtered to one event name. The row cap keeps every read bounded;
 * a name that is not a valid event name is ignored rather than errored.
 */
export async function listRecentSiteEvents(
  env: SiteEventEnv,
  options: RecentSiteEventsOptions,
): Promise<StoredSiteEvent[]> {
  const limit = Math.max(
    1,
    Math.min(MAX_RECENT_EVENTS, Math.floor(options.limit) || DEFAULT_RECENT_EVENTS),
  );
  const name =
    options.name !== undefined && EVENT_NAME_PATTERN.test(options.name)
      ? options.name
      : null;
  const result = name
    ? await env.DB.prepare(
        `SELECT id, name, path, props, occurred_at, sid
         FROM shipsite_events
         WHERE name = ?1
         ORDER BY occurred_at DESC
         LIMIT ?2`,
      )
        .bind(name, limit)
        .all<StoredSiteEventRow>()
    : await env.DB.prepare(
        `SELECT id, name, path, props, occurred_at, sid
         FROM shipsite_events
         ORDER BY occurred_at DESC
         LIMIT ?1`,
      )
        .bind(limit)
        .all<StoredSiteEventRow>();
  return (result.results ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    path: row.path,
    props: parseStoredProps(row.props),
    occurredAt: row.occurred_at,
    sid: row.sid ?? null,
  }));
}
