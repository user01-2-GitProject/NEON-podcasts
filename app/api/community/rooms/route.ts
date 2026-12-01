import { NextResponse } from "next/server";
import { listRooms } from "@/lib/community";
import { sql } from "@/lib/db";
import { currentViewer } from "@/lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The Lounge plus one room per show with published episodes.
export async function GET(req: Request) {
  if (!(await currentViewer(req))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ rooms: await listRooms(sql) });
}
