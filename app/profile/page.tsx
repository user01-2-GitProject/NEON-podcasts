import Link from "next/link";
import { redirect } from "next/navigation";
import SignOutButton from "@/components/SignOutButton";
import { auth } from "@/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Profile: the page behind the profile circle.
export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login?next=/profile");
  const name = session.user.name ?? session.user.email ?? "NEON Listener";
  const image = session.user.image;

  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: "24px 16px", display: "grid", gap: 16, justifyItems: "center" }}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" referrerPolicy="no-referrer" style={{ width: 96, height: 96, borderRadius: "50%", objectFit: "cover" }} />
      ) : (
        <div className="site-circle site-circle-profile" style={{ width: 96, height: 96, fontSize: 36 }} aria-hidden="true">
          {name.charAt(0).toUpperCase()}
        </div>
      )}
      <h1 style={{ margin: 0, fontSize: 20 }}>{name}</h1>
      <p className="muted" style={{ margin: 0 }}>Free plan</p>
      <div style={{ display: "flex", gap: 12 }}>
        <Link href="/settings" className="secondary" style={{ padding: "8px 14px", border: "1px solid var(--hairline)", borderRadius: 8 }}>Settings</Link>
        <SignOutButton />
      </div>
    </main>
  );
}
