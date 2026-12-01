import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import CommunityChat from "@/components/CommunityChat";
import { LOUNGE, listRooms, type Room } from "@/lib/community";
import { sql } from "@/lib/db";
import { fallbackName, getProfile } from "@/lib/profile";
import { subscriberEmail } from "@/lib/subscriptions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const email = subscriberEmail(await auth());
  if (!email) redirect("/login?next=/community");
  const { room } = await searchParams;

  let rooms: Room[] = [];
  let me = { name: fallbackName(email), avatar_url: null as string | null };
  let dbError: string | null = null;
  try {
    rooms = await listRooms(sql);
    const profile = await getProfile(sql, email);
    if (profile) me = { name: profile.display_name, avatar_url: profile.avatar_url };
  } catch (err) {
    dbError = err instanceof Error ? err.message : String(err);
  }
  const initialRoom = rooms.some((r) => r.id === room) ? (room as string) : LOUNGE;

  return (
    <>
      <header className="topbar">
        <h1>
          <Link href="/"><span className="brand">NEON</span> Podcasts</Link>
        </h1>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Link href="/browse" className="btn secondary">Browse</Link>
          <Link href="/subscriptions" className="btn secondary">Following</Link>
          <Link href="/settings" className="btn secondary">Profile</Link>
        </div>
      </header>

      <div className="container wide">
        {dbError ? (
          <div className="panel">
            <p className="error">{dbError}</p>
          </div>
        ) : (
          <CommunityChat rooms={rooms} initialRoom={initialRoom} me={me} />
        )}
      </div>
    </>
  );
}
