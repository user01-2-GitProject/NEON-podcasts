import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { cleanDisplayName, getProfile, updateProfile } from "@/lib/profile";
import { currentViewer } from "@/lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const viewer = await currentViewer(req);
  if (!viewer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const profile = await getProfile(sql, viewer.email);
  if (!profile) return NextResponse.json({ error: "profile not found" }, { status: 404 });
  return NextResponse.json({ profile });
}

// Body: { display_name: string | null } (null or "" resets to the default name).
export async function PATCH(req: Request) {
  const viewer = await currentViewer(req);
  if (!viewer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || !("display_name" in body)) {
    return NextResponse.json({ error: "display_name is required" }, { status: 400 });
  }
  const name = cleanDisplayName(body.display_name);
  if ("error" in name) return NextResponse.json({ error: name.error }, { status: 400 });
  if (!(await updateProfile(sql, viewer.email, { displayName: name.value }))) {
    return NextResponse.json({ error: "profile not found" }, { status: 404 });
  }
  return NextResponse.json({ profile: await getProfile(sql, viewer.email) });
}
