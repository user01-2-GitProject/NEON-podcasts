import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { deleteMedia, formImage, saveMedia } from "@/lib/media";
import { getProfile, updateProfile } from "@/lib/profile";
import { currentViewer } from "@/lib/viewer";

export const runtime = "nodejs";

// Multipart upload, field `file`: GIF (animated is fine), PNG, JPEG or WebP, up to 2 MB.
export async function POST(req: Request) {
  const viewer = await currentViewer(req);
  if (!viewer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "expected multipart form data" }, { status: 400 });
  const image = await formImage(form, "avatar");
  if (!image) return NextResponse.json({ error: "file is required" }, { status: 400 });
  if ("error" in image) return NextResponse.json({ error: image.error }, { status: image.status });

  const mediaId = await saveMedia(sql, { ownerEmail: viewer.email, kind: "avatar", image });
  const result = await updateProfile(sql, viewer.email, { avatarMediaId: mediaId });
  if (!result) {
    await deleteMedia(sql, mediaId);
    return NextResponse.json({ error: "profile not found" }, { status: 404 });
  }
  await deleteMedia(sql, result.replacedAvatarId);
  return NextResponse.json({ profile: await getProfile(sql, viewer.email) }, { status: 201 });
}

export async function DELETE(req: Request) {
  const viewer = await currentViewer(req);
  if (!viewer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const result = await updateProfile(sql, viewer.email, { avatarMediaId: null });
  if (!result) return NextResponse.json({ error: "profile not found" }, { status: 404 });
  await deleteMedia(sql, result.replacedAvatarId);
  return NextResponse.json({ profile: await getProfile(sql, viewer.email) });
}
