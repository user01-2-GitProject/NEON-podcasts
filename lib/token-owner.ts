import { auth } from "@/auth";
import { roleForEmail } from "@/lib/auth";
import { currentCaller } from "@/lib/current-user";
import { sql } from "@/lib/db";

// True when the caller is an approved owner, resolved from EITHER the browser
// cookie session OR an owner's (read-capable) bearer token. Use this to gate
// owner-private GET reads in handlers, since middleware only enforces owner on
// mutations — every GET reaches the handler for any signed-in user/token.
export async function isOwnerRequest(req: Request): Promise<boolean> {
  const caller = await currentCaller({
    session: await auth(),
    authHeader: req.headers.get("authorization"),
    db: sql,
  });
  return !!caller && caller.role === "owner" && caller.ownerApproved === true;
}

export async function ownerId(): Promise<string | null> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email || (session.user as { role?: string }).role !== "owner" || roleForEmail(email) !== "owner") {
    return null;
  }
  const rows = (await sql`
    select id from users where email = ${email} and role = 'owner' and owner_approved = true
  `) as { id: string }[];
  return rows[0]?.id ?? null;
}
