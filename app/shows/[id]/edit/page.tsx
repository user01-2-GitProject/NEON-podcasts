import { notFound, redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { auth } from "@/auth";
import ShowSpecForm from "@/components/ShowSpecForm";
import ThemeToggle from "@/components/ThemeToggle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Edit a show: the same questions as a new show, filled in with what the show
// has now. Saving never touches episodes. Saving goes through PUT /api/shows/[id]/spec,
// which is owner-only (middleware) and validates like create.
export default async function EditShowPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const user = session?.user as { role?: string; isAdmin?: boolean } | undefined;
  const canEdit = user?.role === "owner" || user?.isAdmin === true;
  const { id } = await params;
  if (!canEdit) redirect(`/shows/${id}`);
  const rows = (await sql`select id, title from shows where id = ${id}`) as { id: string; title: string }[];
  if (!rows[0]) notFound();

  return (
    <>
      <header className="topbar">
        <h1>
          <span className="brand">NEON</span> Podcasts
        </h1>
        <a href={`/shows/${id}`} className="btn secondary">
          ← Back to {rows[0].title}
        </a>
        <ThemeToggle />
      </header>
      <div className="container">
        <ShowSpecForm editShowId={id} />
      </div>
    </>
  );
}
