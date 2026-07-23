import { getEnv } from "@/server/env";
import { clientIp, errorJson, hmacHex, json } from "@/server/http";
import { currentUser, isPro } from "@/server/auth";
import { reserveUploadSlot } from "@/server/ratelimit";

export const dynamic = "force-dynamic";

// Audio uploads for /tools/mp3-to-text. The file is stored in R2 under an
// unguessable key, transcribed by /api/transcribe (which fetches it back via
// /files/{key}), then deleted. /files/{key} enforces a short TTL and an R2
// lifecycle rule is the final backstop for abandoned uploads.

const EXT_BY_MIME: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/ogg": "ogg",
};

const FREE_MAX_BYTES = 8 * 1024 * 1024; // ~5 min mp3
const PRO_MAX_BYTES = 80 * 1024 * 1024; // ~60 min mp3

function extFromName(name: string): string | null {
  const m = name.toLowerCase().match(/\.(mp3|m4a|aac|wav|ogg)$/);
  return m ? m[1] : null;
}

/** Best-effort audio container sniff — rejects a .mp3-named PDF/HTML/etc. */
function looksLikeAudio(head: Uint8Array): boolean {
  const ascii = (start: number, str: string) =>
    [...str].every((ch, i) => head[start + i] === ch.charCodeAt(0));

  if (ascii(0, "ID3")) return true; // MP3 with ID3 tag
  if (head[0] === 0xff && (head[1] & 0xe0) === 0xe0) return true; // MP3 frame sync / ADTS AAC
  if (ascii(0, "RIFF") && ascii(8, "WAVE")) return true; // WAV
  if (ascii(0, "OggS")) return true; // OGG
  if (ascii(4, "ftyp")) return true; // MP4/M4A container
  return false;
}

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const ip = clientIp(req);

  // Independent hourly cap so uploads can't be hammered without transcribing.
  const gate = await reserveUploadSlot(env, ip);
  if (!gate.ok) {
    return errorJson("Too many uploads. Please slow down and try again shortly.", 429);
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return errorJson("No file received.", 400);
  }

  // Resolve extension from MIME or filename; reject anything we don't accept.
  const ext = EXT_BY_MIME[file.type] || extFromName(file.name);
  if (!ext) {
    return errorJson("Unsupported file type. Use MP3, M4A, WAV, AAC, or OGG.", 415);
  }

  const user = await currentUser(req, env);
  const pro = user ? isPro(user) : false;
  const maxBytes = pro ? PRO_MAX_BYTES : FREE_MAX_BYTES;
  if (file.size === 0) return errorJson("That file is empty.", 400);
  if (file.size > maxBytes) {
    return errorJson(
      pro
        ? "File too large (max ~60 minutes)."
        : "File too large for the free tier (~5 minutes). Upgrade to Pro for longer files.",
      413,
    );
  }

  // Content sniff: the declared type/extension isn't enough on its own.
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!looksLikeAudio(head)) {
    return errorJson("That file doesn't look like supported audio.", 415);
  }

  const fileKey = `${crypto.randomUUID()}.${ext}`;
  const owner = user?.id ?? `anon:${await hmacHex(env.RATE_LIMIT_SECRET, ip)}`;
  try {
    await env.UPLOADS.put(fileKey, file.stream(), {
      httpMetadata: { contentType: file.type || `audio/${ext}` },
      customMetadata: { uploadedAt: new Date().toISOString(), owner },
    });
  } catch (err) {
    console.error("upload error", err);
    return errorJson("Upload failed. Please try again.", 500);
  }

  return json({ fileKey });
}
