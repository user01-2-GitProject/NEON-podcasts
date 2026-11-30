import { NextResponse } from "next/server";
import { SETTING_KEYS, getSettings, radioConfigFrom, setSettings } from "@/lib/settings";
import { ownerId } from "@/lib/token-owner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function view() {
  const radio = radioConfigFrom(await getSettings());
  return { radio };
}

const json = async () => NextResponse.json(await view(), { headers: { "Cache-Control": "no-store" } });

// Owner-only (browser session): configure the app's radio stream slot.
export async function GET() {
  if (!(await ownerId())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return json();
}

export async function POST(req: Request) {
  if (!(await ownerId())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "invalid JSON" }, { status: 400 });

  const updates: Record<string, string | null> = {};
  if ("url" in body) {
    if (body.url !== null && typeof body.url !== "string") {
      return NextResponse.json({ error: "url must be a string or null" }, { status: 400 });
    }
    const raw = typeof body.url === "string" ? body.url.trim() : "";
    if (!raw) {
      updates[SETTING_KEYS.radioStreamUrl] = null;
      updates[SETTING_KEYS.radioStreamLabel] = null;
    } else {
      let parsed: URL;
      try {
        parsed = new URL(raw);
      } catch {
        return NextResponse.json({ error: "url must be a valid http(s) URL" }, { status: 400 });
      }
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return NextResponse.json({ error: "url must be a valid http(s) URL" }, { status: 400 });
      }
      updates[SETTING_KEYS.radioStreamUrl] = parsed.toString();
    }
  }

  if ("label" in body) {
    if (body.label !== null && typeof body.label !== "string") {
      return NextResponse.json({ error: "label must be a string or null" }, { status: 400 });
    }
    const label = typeof body.label === "string" ? body.label.trim().slice(0, 80) : "";
    updates[SETTING_KEYS.radioStreamLabel] = label || null;
  }

  if (Object.keys(updates).length) await setSettings(updates);
  return json();
}
