import Link from "next/link";

export const runtime = "nodejs";

export const metadata = {
  title: "The 5W Global Atlas — NEON",
  description:
    "A newspaper-style morning brief answering who, what, when, where, why and how, rated 1-10 for severity on a 3D zoomable globe heat map.",
};

export default function FiveWPage() {
  return (
    <main style={{ display: "flex", flexDirection: "column", height: "100vh", margin: 0, padding: 0 }}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.5rem 1rem",
          background: "var(--navy, inherit)",
          flexShrink: 0
        }}
      >
        <Link href="/" aria-label="NEON home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/neon-logo-orbit-still.png" alt="NEON" height={36} />
        </Link>
        <Link href="/blog/one-shot-atlas" style={{ color: "inherit", fontSize: 14 }}>
          How we one-shot it →
        </Link>
      </header>
      <iframe
        src="/5w-atlas.html"
        title="The 5W Global Atlas"
        style={{ border: 0, width: "100%", flex: 1, display: "block" }}
      />
    </main>
  );
}
