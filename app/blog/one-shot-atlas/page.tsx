import Link from "next/link";

export const runtime = "nodejs";

export const metadata = {
  title: "One prompt, one morning paper — NEON",
  description:
    "We one-shot The 5W Global Atlas for the MongoDB Build Lab contest: a single prompt, a live 3D globe of the day's news.",
};

export default function OneShotAtlasPost() {
  return (
    <main className="container">
      <p>
        <Link href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/neon-logo-orbit-still.png" alt="NEON" height={36} />
        </Link>
      </p>
      <h1>One prompt, one morning paper</h1>
      <p>December 18, 2026</p>
      <p>
        For the MongoDB Build Lab contest we set ourselves a rule: one prompt, no follow-up
        questions, ship whatever comes back. This is the prompt, word for word:
      </p>
      <blockquote>
        a newspaper-style morning brief titled &quot;The 5W Global Atlas&quot; citing major news
        sources from around the world, answering who, what, when, where, why and how for each
        story, sorted by topic, location and event severity (1-10) pinned into a daily-updated 3D
        zoomable globe heat map, color coded grid pattern articles become a sharable, filterable,
        searchable by categories daily companion.
      </blockquote>
      <p>
        What came back is a broadsheet that fetches the day&apos;s stories from the wires, briefs
        each one who / what / when / where / why / how with a cited source, rates the event 1-10
        for severity, and pins it on a spinning globe you can zoom and filter. It rebuilds itself
        every morning. No account, nothing to install — a link anyone can open.
      </p>
      <p>
        <Link href="/5W">Read today&apos;s edition →</Link>
      </p>
      <p>
        That&apos;s the NEON way: needlessly engineered, shipped anyway. The Atlas sits beside our
        daily shows — 5W USA and 5W Global — as the print companion to the audio.
      </p>
    </main>
  );
}
