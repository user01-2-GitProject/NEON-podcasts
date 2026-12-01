import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { deleteMedia, formImage, mediaUrl, saveMedia, UUID_RE } from "@/lib/media";
import { currentViewer } from "@/lib/viewer";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

async function setCover(showId: string, mediaId: string | null): Promise<{ previous: string | null } | null> {
  const rows = (await sql`
    update shows s set cover_media_id = ${mediaId}::uuid
    from (select cover_media_id from shows where id = ${showId}) prev
    where s.id = ${showId}
    returning prev.cover_media_id as previous
  `) as { previous: string | null }[];
  return rows[0] ?? null;
}

// Owner-only (middleware). Multipart field `file`: GIF (animated is fine), PNG, JPEG or WebP, up to 4 MB.
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const viewer = await currentViewer(req);
  if (!viewer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "expected multipart form data" }, { status: 400 });
  const image = await formImage(form, "cover");
  if (!image) return NextResponse.json({ error: "file is required" }, { status: 400 });
  if ("error" in image) return NextResponse.json({ error: image.error }, { status: image.status });

  const mediaId = await saveMedia(sql, { ownerEmail: viewer.email, kind: "cover", image });
  const result = await setCover(id, mediaId);
  if (!result) {
    await deleteMedia(sql, mediaId);
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  await deleteMedia(sql, result.previous);
  return NextResponse.json({ cover_url: mediaUrl(mediaId) }, { status: 201 });
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const result = await setCover(id, null);
  if (!result) return NextResponse.json({ error: "not found" }, { status: 404 });
  await deleteMedia(sql, result.previous);
  return NextResponse.json({ cover_url: null });
}
