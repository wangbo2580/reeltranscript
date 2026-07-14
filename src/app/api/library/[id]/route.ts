import { currentUser } from "@/server/auth";
import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

function validId(id: string): boolean {
  return /^[0-9a-f-]{36}$/i.test(id);
}

export async function PATCH(req: Request, { params }: Params): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to manage your library.", 401);

  const { id } = await params;
  if (!validId(id)) return errorJson("Invalid library item.", 400);

  const body = (await req.json().catch(() => null)) as {
    title?: string;
    tags?: string[];
  } | null;
  if (!body) return errorJson("Invalid update.", 400);

  const title = body.title?.trim().slice(0, 160) || null;
  const tags = (body.tags ?? [])
    .filter((tag): tag is string => typeof tag === "string")
    .map((tag) => tag.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);

  const result = await env.DB.prepare(
    `UPDATE saved_transcripts
       SET title = ?1, tags_json = ?2, updated_at = datetime('now')
     WHERE id = ?3 AND user_id = ?4`,
  )
    .bind(title, JSON.stringify(tags), id, user.id)
    .run();

  if (result.meta.changes === 0) return errorJson("Library item not found.", 404);
  return json({ updated: true, title, tags });
}

export async function DELETE(req: Request, { params }: Params): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to manage your library.", 401);

  const { id } = await params;
  if (!validId(id)) return errorJson("Invalid library item.", 400);

  const result = await env.DB.prepare(
    `DELETE FROM saved_transcripts WHERE id = ?1 AND user_id = ?2`,
  )
    .bind(id, user.id)
    .run();

  if (result.meta.changes === 0) return errorJson("Library item not found.", 404);
  return json({ deleted: true });
}
