import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { sql } from "@/lib/db";
import { currentUserId } from "@/lib/me";
import { createAgentToken, listMyTokens, parseAgentTokenInput, revokeAllMyTokens } from "@/lib/me-tokens";
import { clientIp, tokenCreateLimiter, rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const rl = rateLimitResponse(tokenCreateLimiter.hit(clientIp(req)));
  if (rl) return rl;
  const session = await auth();
  const email = session?.user?.email;
  if (typeof email !== "string" || email.length === 0) {
    return NextResponse.json({ error: "Please sign in on the website to do this. An app key can't." }, { status: 403 });
  }

  const users = (await sql`select id from users where email = ${email} limit 1`) as { id: string }[];
  const userId = users[0]?.id;
  if (!userId) return NextResponse.json({ error: "Please sign in on the website to do this. An app key can't." }, { status: 403 });

  const input = parseAgentTokenInput(await req.json().catch(() => null));
  if (!input) return NextResponse.json({ error: "Give the device a name and pick read-only or read-write." }, { status: 400 });

  let token;
  try {
    token = await createAgentToken(sql, userId, input.label, input.scope);
  } catch (err) {
    if (err instanceof Error && err.message.includes("too many")) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
  return NextResponse.json(token, {
    status: 201,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(req: Request) {
  const userId = await currentUserId(req);
  if (!userId) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const tokens = await listMyTokens(sql, userId);
  return NextResponse.json({ tokens }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(req: Request) {
  const userId = await currentUserId(req);
  if (!userId) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const revoked = await revokeAllMyTokens(sql, userId);
  return NextResponse.json({ ok: true, revoked }, { headers: { "Cache-Control": "no-store" } });
}
