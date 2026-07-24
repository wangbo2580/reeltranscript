import { getEnv } from "@/server/env";
import { isLiveUpload, removeUpload } from "@/server/uploads";

export const dynamic = "force-dynamic";

// Serves an uploaded audio file from R2 so the ASR provider (Aliyun DashScope,
// which fetches file_urls) can read it. Keys are random UUIDs written by
// /api/upload; the file is deleted right after transcription. The strict key
// pattern prevents enumerating or traversing the bucket.
const KEY_RE = /^[0-9a-f-]{36}\.(mp3|m4a|aac|wav|ogg)$/i;

// Short serving window: the ASR provider fetches within seconds. Anything older
// is an abandoned/leaked upload — delete it and 404 rather than serve it. An R2
// lifecycle rule is the final backstop, not the only cleanup path.
const TTL_MS = 30 * 60 * 1000;

type Params = { params: Promise<{ key: string }> };

export async function GET(_req: Request, { params }: Params): Promise<Response> {
  const { key } = await params;
  if (!KEY_RE.test(key)) {
    return new Response("Not found", { status: 404 });
  }

  const env = getEnv();
  if (!(await isLiveUpload(env, key))) {
    await removeUpload(env, key);
    return new Response("Not found", { status: 404 });
  }
  const object = await env.UPLOADS.get(key);
  if (!object) {
    return new Response("Not found", { status: 404 });
  }

  const uploadedAt =
    object.customMetadata?.createdAt ?? object.customMetadata?.uploadedAt;
  if (uploadedAt) {
    const ageMs = Date.now() - Date.parse(uploadedAt);
    if (Number.isFinite(ageMs) && ageMs > TTL_MS) {
      await removeUpload(env, key);
      return new Response("Not found", { status: 404 });
    }
  }

  const headers = new Headers();
  headers.set(
    "content-type",
    object.httpMetadata?.contentType || "application/octet-stream",
  );
  headers.set("content-length", String(object.size));
  headers.set("cache-control", "private, no-store");
  return new Response(object.body, { headers });
}
