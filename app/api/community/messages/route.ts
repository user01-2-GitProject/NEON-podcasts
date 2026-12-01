import { NextResponse } from "next/server";
import { checkMessage, listMessages, postMessage, roomShowId } from "@/lib/community";
import { sql } from "@/lib/db";
import { formImage, saveMedia, type UploadedImage } from "@/lib/media";
import { showExists } from "@/lib/subscriptions";
import { currentViewer } from "@/lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET ?room=lounge|<showId> → the room's latest messages, oldest first.
export async function GET(req: Request) {
  const viewer = await currentViewer(req);
  if (!viewer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const showId = roomShowId(new URL(req.url).searchParams.get("room"));
  if (showId === undefined) return NextResponse.json({ error: "room must be 'lounge' or a show id" }, { status: 400 });
  const messages = await listMessages(sql, { showId, viewerEmail: viewer.email, viewerIsOwner: viewer.isOwner });
  return NextResponse.json({ messages });
}

// JSON { room, body?, sticker? } or multipart with the same fields plus an
// optional `file` image (GIF, PNG, JPEG or WebP, up to 4 MB).
export async function POST(req: Request) {
  const viewer = await currentViewer(req);
  if (!viewer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let fields: { room?: unknown; body?: unknown; sticker?: unknown } | null;
  let image: UploadedImage | null = null;
  if ((req.headers.get("content-type") || "").startsWith("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    if (!form) return NextResponse.json({ error: "invalid form data" }, { status: 400 });
    const upload = await formImage(form, "chat");
    if (upload && "error" in upload) return NextResponse.json({ error: upload.error }, { status: upload.status });
    image = upload;
    fields = { room: form.get("room"), body: form.get("body"), sticker: form.get("sticker") };
  } else {
    fields = await req.json().catch(() => null);
    if (!fields || typeof fields !== "object") return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const showId = roomShowId(fields.room);
  if (showId === undefined) return NextResponse.json({ error: "room must be 'lounge' or a show id" }, { status: 400 });
  if (showId && !(await showExists(sql, showId))) return NextResponse.json({ error: "show not found" }, { status: 404 });
  const message = checkMessage(fields, image !== null);
  if ("error" in message) return NextResponse.json({ error: message.error }, { status: 400 });

  const mediaId = image ? await saveMedia(sql, { ownerEmail: viewer.email, kind: "chat", image }) : null;
  const id = await postMessage(sql, { authorEmail: viewer.email, showId, message, mediaId });
  return NextResponse.json({ id }, { status: 201 });
}
