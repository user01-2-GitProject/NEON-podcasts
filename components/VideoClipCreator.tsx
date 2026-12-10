"use client";

import { useState, useCallback } from "react";
import type { VideoFormat } from "@/lib/video-render";

export default function VideoClipCreator({
  episodeId,
  audioUrl,
  coverUrl,
  title,
  script,
  showTitle,
}: {
  episodeId: string;
  audioUrl: string;
  coverUrl: string;
  title: string;
  script: string;
  showTitle: string;
}) {
  const [format, setFormat] = useState<VideoFormat>("square");
  const [clipMode, setClipMode] = useState<"full" | "clip">("clip");
  const [progress, setProgress] = useState<number | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const busy = progress !== null && progress < 100;

  const create = useCallback(async () => {
    setError(null);
    setDownloadUrl(null);
    setProgress(0);
    try {
      const { renderVideo } = await import("@/lib/video-render");
      const blob = await renderVideo({
        audioUrl,
        coverUrl,
        title,
        script,
        showTitle,
        format,
        maxDuration: clipMode === "clip" ? 60 : 0,
        onProgress: setProgress,
      });
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setProgress(null);
    }
  }, [audioUrl, coverUrl, title, script, showTitle, format, clipMode]);

  const fileName = `${title.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase()}-${format}${clipMode === "clip" ? "-clip" : ""}.webm`;

  return (
    <details className="video-creator" style={{ marginTop: 8 }}>
      <summary className="btn secondary" style={{ cursor: "pointer" }}>
        Create video clip
      </summary>
      <div style={{ padding: "12px 0", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <label style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <input
              type="radio"
              name={`fmt-${episodeId}`}
              checked={format === "square"}
              onChange={() => setFormat("square")}
              disabled={busy}
            />
            Square (1:1)
          </label>
          <label style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <input
              type="radio"
              name={`fmt-${episodeId}`}
              checked={format === "vertical"}
              onChange={() => setFormat("vertical")}
              disabled={busy}
            />
            Vertical (9:16)
          </label>
          <span style={{ margin: "0 8px", color: "var(--muted)" }}>|</span>
          <label style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <input
              type="radio"
              name={`len-${episodeId}`}
              checked={clipMode === "clip"}
              onChange={() => setClipMode("clip")}
              disabled={busy}
            />
            First 60s
          </label>
          <label style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <input
              type="radio"
              name={`len-${episodeId}`}
              checked={clipMode === "full"}
              onChange={() => setClipMode("full")}
              disabled={busy}
            />
            Full episode
          </label>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="btn" onClick={create} disabled={busy}>
            {busy ? `Rendering… ${progress}%` : "Render video"}
          </button>
          {downloadUrl ? (
            <a className="btn" href={downloadUrl} download={fileName}>
              Download {format === "vertical" ? "Reel/Short" : "video"}
            </a>
          ) : null}
        </div>

        {busy ? (
          <div style={{ background: "var(--border)", borderRadius: 4, height: 6, overflow: "hidden" }}>
            <div
              style={{
                width: `${progress}%`,
                height: "100%",
                background: "var(--text)",
                transition: "width 0.3s",
              }}
            />
          </div>
        ) : null}

        {error ? <span className="error">{error}</span> : null}

        <p className="muted" style={{ fontSize: 12 }}>
          Renders in your browser — no upload needed. {format === "vertical" ? "Perfect for TikTok, Reels, and Shorts." : "Great for sharing on social media."}
          {clipMode === "full" ? " Full-episode render takes as long as the episode plays." : ""}
        </p>
      </div>
    </details>
  );
}
