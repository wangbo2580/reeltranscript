import { getEnv } from "@/server/env";
import { clientIp, errorJson, json } from "@/server/http";
import { currentUser, isPro } from "@/server/auth";
import { reserveUploadAttempt } from "@/server/ratelimit";
import { cleanupExpiredUploads, removeUpload, trackUpload, uploadOwnerHash } from "@/server/uploads";
import { audioKindMatchesExtension, detectAudioKind } from "@/server/audio-validation";

export const dynamic = "force-dynamic";

// Audio uploads for /tools/mp3-to-text. The file is stored in R2 under an
// unguessable key, transcribed by /api/transcribe (which fetches it back via
// /files/{key}), then deleted. A 1-day R2 lifecycle rule is the backstop for
// abandoned uploads.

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
export async function POST(req: Request): Promise<Response> {
  const env = getEnv();

  const ip = clientIp(req);
  if (!(await reserveUploadAttempt(env, ip))) {
    return errorJson("Too many uploads. Please wait before trying again.", 429);
  }
  await cleanupExpiredUploads(env).catch((error) => console.error("upload cleanup error", error));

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

  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const detected = detectAudioKind(header);
  if (!detected || !audioKindMatchesExtension(detected, ext)) {
    return errorJson("The file contents do not match a supported audio format.", 415);
  }

  const fileKey = `${crypto.randomUUID()}.${ext}`;
  try {
    const ownerHash = await uploadOwnerHash(env, { userId: user?.id, ip });
    // Register first so an ambiguous storage write always has a cleanup record.
    await trackUpload(env, { key: fileKey, ownerHash, size: file.size });
    try {
      await env.UPLOADS.put(fileKey, file.stream(), {
        httpMetadata: { contentType: file.type || `audio/${ext}` },
        customMetadata: {
          createdAt: new Date().toISOString(),
          ownerHash,
          temporary: "true",
        },
      });
    } catch (error) {
      await removeUpload(env, fileKey);
      throw error;
    }
  } catch (err) {
    console.error("upload error", err);
    return errorJson("Upload failed. Please try again.", 500);
  }

  return json({ fileKey });
}
