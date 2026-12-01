import { auth } from "@/auth";
import { roleForEmail } from "@/lib/auth";
import { currentUserEmail } from "@/lib/current-user";
import { sql } from "@/lib/db";

// The signed-in caller (cookie session or bearer token) for community routes.
// Owners (OWNER_EMAILS) can moderate: delete any chat message.
export async function currentViewer(req: Request): Promise<{ email: string; isOwner: boolean } | null> {
  const email = await currentUserEmail({
    session: await auth(),
    authHeader: req.headers.get("authorization"),
    db: sql,
  });
  return email ? { email, isOwner: roleForEmail(email) === "owner" } : null;
}
