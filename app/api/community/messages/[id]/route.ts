import { NextResponse } from "next/server";
import { deleteMessage } from "@/lib/community";
import { sql } from "@/lib/db";
import { deleteMedia } from "@/lib/media";
import { currentViewer } from "@/lib/viewer";

export const runtime = "nodejs";

// Authors delete their own messages; owners can delete any.
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await currentViewer(req);
  if (!viewer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const result = await deleteMessage(sql, { id, viewerEmail: viewer.email, viewerIsOwner: viewer.isOwner });
  if (!result.deleted) return NextResponse.json({ error: "message not found" }, { status: 404 });
  await deleteMedia(sql, result.mediaId);
  return NextResponse.json({ ok: true });
}
