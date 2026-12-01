"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const COVER_MAX_BYTES = 4 * 1024 * 1024;

// Owner-only cover art upload for a show. GIF covers animate in the app; the
// RSS feed keeps the network cover for them because podcast apps need JPEG/PNG.
export default function CoverArtPanel({ showId, coverUrl }: { showId: string; coverUrl: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(init: RequestInit) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/shows/${showId}/cover`, init);
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Request failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  function upload(file: File | undefined) {
    if (!file) return;
    if (file.size > COVER_MAX_BYTES) {
      setError("Cover art is limited to 4 MB.");
      return;
    }
    const form = new FormData();
    form.append("file", file);
    send({ method: "POST", body: form });
  }

  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <label className="btn secondary file-btn">
          {busy ? "Uploading..." : coverUrl ? "Change cover art" : "Add cover art"}
          <input
            type="file"
            accept="image/gif,image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {coverUrl ? (
          <button className="secondary" type="button" disabled={busy} onClick={() => send({ method: "DELETE" })}>
            Remove cover
          </button>
        ) : null}
      </div>
      <p className="muted">GIF, PNG, JPEG or WebP up to 4 MB. GIFs animate here; podcast apps get the network cover for them.</p>
      {error ? <p className="error" role="alert">{error}</p> : null}
    </div>
  );
}
