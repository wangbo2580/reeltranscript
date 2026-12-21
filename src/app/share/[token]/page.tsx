import Link from "next/link";
import { getEnv } from "@/server/env";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Shared transcript · ReelTranscript",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

type PageParams = { params: Promise<{ token: string }> };

type SharedTranscript = {
  title: string | null;
  source_url: string;
  platform: string;
  transcript: string;
  language: string | null;
  timestamps_json: string | null;
  created_at: string;
};

type SharedSegment = { start: number; end: number; text: string };

// Tokens are 128-bit random hex strings minted by /api/library/[id]/share.
// Anything else is invalid by construction and never reaches D1.
const TOKEN_RE = /^[0-9a-f]{32}$/;

function parseSegments(raw: string | null): SharedSegment[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((segment): segment is SharedSegment => {
      const candidate = (segment ?? null) as Partial<SharedSegment> | null;
      return (
        typeof candidate?.start === "number" &&
        typeof candidate?.end === "number" &&
        typeof candidate?.text === "string" &&
        candidate.text.trim().length > 0
      );
    });
  } catch {
    return [];
  }
}

function formatTimestamp(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const two = (value: number) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${two(minutes)}:${two(secs)}` : `${minutes}:${two(secs)}`;
}

function ShareUnavailable() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-xl font-bold text-ink">This share link is no longer available</h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
        The owner turned off sharing, or the link was copied incorrectly. Ask them for a new link, or make your own transcript.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-iris px-5 text-sm font-semibold text-white"
      >
        Try ReelTranscript
      </Link>
    </main>
  );
}

export default async function SharedTranscriptPage({ params }: PageParams) {
  const { token } = await params;
  if (!TOKEN_RE.test(token)) return <ShareUnavailable />;

  let row: SharedTranscript | null = null;
  try {
    const env = getEnv();
    row = await env.DB.prepare(
      `SELECT t.title, t.source_url, t.platform, t.transcript, t.language,
              t.timestamps_json, s.created_at
         FROM saved_transcript_shares s
         JOIN saved_transcripts t ON t.id = s.saved_transcript_id
        WHERE s.token = ?1`,
    )
      .bind(token)
      .first<SharedTranscript>();
  } catch {
    return <ShareUnavailable />;
  }
  if (!row) return <ShareUnavailable />;

  const segments = parseSegments(row.timestamps_json);
  const heading = row.title?.trim() || "Shared transcript";

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-irislight">
        Read-only shared transcript · {row.platform}
      </p>
      <h1 className="mt-2 break-words text-2xl font-bold text-ink">{heading}</h1>
      <p className="mt-1 text-xs text-muted">
        {row.language ? `${row.language} · ` : ""}Shared {row.created_at.slice(0, 10)} · View only — the owner controls this transcript.
      </p>
      <a
        href={row.source_url}
        target="_blank"
        rel="noreferrer"
        className="mt-1 block max-w-full truncate text-sm text-muted underline decoration-linesub underline-offset-4"
      >
        {row.source_url}
      </a>

      <article className="mt-6 rounded-xl border border-line bg-surface p-5">
        {segments.length > 0 ? (
          <ol className="space-y-3">
            {segments.map((segment, index) => (
              <li key={index} className="text-sm leading-6 text-body">
                <span className="mr-2 font-mono text-xs text-faint">
                  [{formatTimestamp(segment.start)}–{formatTimestamp(segment.end)}]
                </span>
                {segment.text}
              </li>
            ))}
          </ol>
        ) : (
          <p className="whitespace-pre-wrap text-sm leading-6 text-body">{row.transcript}</p>
        )}
      </article>

      <p className="mt-4 text-xs leading-5 text-faint">
        This page is a read-only snapshot shared by the transcript owner. Sign in to your own ReelTranscript account to edit, translate, or export your library.
      </p>
      <Link
        href="/"
        className="mt-4 inline-flex min-h-10 items-center rounded-lg border border-iris/50 px-3.5 text-xs font-semibold text-irislight"
      >
        Create your own transcript
      </Link>
    </main>
  );
}
