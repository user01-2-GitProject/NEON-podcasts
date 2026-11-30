import { NextResponse } from "next/server";
import { resolveRadioConfig } from "@/lib/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public read-only radio slot config. The app can play this without auth;
// owners configure it in /settings.
export async function GET() {
  const radio = await resolveRadioConfig();
  return NextResponse.json({ radio }, { headers: { "Cache-Control": "no-store" } });
}
