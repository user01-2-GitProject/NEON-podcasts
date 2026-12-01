import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getMedia } from "@/lib/media";
import { currentViewer } from "@/lib/viewer";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

// Serves an uploaded image byte-for-byte (GIFs keep animating). Show cover art
// is public, like the /listen page and RSS feed that show it; profile pictures
// and chat images need a signed-in caller. Middleware lets GETs through so this
// route can make that call.
export async function GET(req: Request, { params }: Params) {
  const { id } = await params;
  const media = await getMedia(sql, id);
  if (!media) return NextResponse.json({ error: "not found" }, { status: 404 });
  const isPublic = media.kind === "cover";
  if (!isPublic && !(await currentViewer(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return new Response(new Uint8Array(media.bytes), {
    headers: {
      "Content-Type": media.contentType,
      "Content-Length": String(media.bytes.length),
      // Media rows are never edited in place (a new upload gets a new id).
      "Cache-Control": `${isPublic ? "public" : "private"}, max-age=31536000, immutable`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
