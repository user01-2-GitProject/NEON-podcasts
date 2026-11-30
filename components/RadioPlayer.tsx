"use client";

import { useEffect, useState } from "react";
import AudioPlayer from "@/components/AudioPlayer";

type Radio = { url: string | null; label: string | null };

// Public radio slot player. It renders nothing when no stream is configured.
export default function RadioPlayer() {
  const [radio, setRadio] = useState<Radio | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/radio", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active) setRadio((data as { radio?: Radio } | null)?.radio ?? { url: null, label: null });
      })
      .catch(() => {
        if (active) setRadio({ url: null, label: null });
      });
    return () => {
      active = false;
    };
  }, []);

  if (!radio?.url) return null;
  return (
    <section className="panel">
      <h2>{radio.label || "Radio"}</h2>
      <p className="muted" style={{ marginTop: 0 }}>Live stream slot. Audio comes from the configured stream URL.</p>
      <AudioPlayer src={radio.url} title={radio.label || "Radio"} />
    </section>
  );
}
