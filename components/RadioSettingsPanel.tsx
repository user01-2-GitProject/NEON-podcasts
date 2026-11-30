"use client";

import { useEffect, useState } from "react";

type RadioView = { radio: { url: string | null; label: string | null } };

// Owner-only: configures the optional radio stream slot. No station is built;
// the app just plugs in whatever http(s) stream URL is provided.
export default function RadioSettingsPanel() {
  const [view, setView] = useState<RadioView | null>(null);
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function send(init?: RequestInit) {
    const res = await fetch("/api/settings/radio", init);
    const data = (await res.json().catch(() => ({}))) as RadioView & { error?: string };
    if (!res.ok) throw new Error(data.error || "Request failed");
    setView(data);
    setUrl(data.radio.url ?? "");
    setLabel(data.radio.label ?? "");
  }

  useEffect(() => {
    send().catch((err) => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await send({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() || null, label: label.trim() || null }),
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <h2>Radio slot</h2>
      <p className="muted">
        Plug in a live radio stream URL. NEON does not host or build a radio station; the app simply plays this stream
        when one is configured. Leave the URL blank to hide the slot.
      </p>
      {view === null && !error ? <p className="muted">Loading…</p> : null}
      <form onSubmit={save}>
        <label htmlFor="radio-url">Stream URL</label>
        <input
          id="radio-url"
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="https://example.com/live.mp3"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <label htmlFor="radio-label" style={{ marginTop: 12 }}>Label (optional)</label>
        <input
          id="radio-label"
          type="text"
          maxLength={80}
          placeholder="NEON Radio"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        {error ? <p className="error">{error}</p> : null}
        {saved ? <p className="muted" style={{ marginTop: 8 }}>✅ Saved</p> : null}
        <div style={{ marginTop: 14, display: "flex", gap: 8 }}>
          <button type="submit" disabled={busy || view === null}>{busy ? "Saving…" : "Save radio slot"}</button>
          {view?.radio.url ? (
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => {
                setUrl("");
                setLabel("");
                void send({
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ url: null, label: null }),
                }).then(() => setSaved(true), (err) => setError(err instanceof Error ? err.message : String(err)));
              }}
            >
              Clear slot
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
