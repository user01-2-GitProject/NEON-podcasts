"use client";

import { useState } from "react";

export default function MiniPlayer({
  title,
  subtitle,
  imageUrl,
}: {
  title?: string;
  subtitle?: string;
  imageUrl?: string;
}) {
  const [playing, setPlaying] = useState(false);

  if (!title) return null;

  return (
    <div className="mini-player" role="complementary" aria-label="Now playing">
      {imageUrl ? (
        <img className="mini-player-art" src={imageUrl} alt="" width={44} height={44} />
      ) : (
        <div className="mini-player-art mini-player-art-placeholder" />
      )}
      <div className="mini-player-info">
        <span className="mini-player-title">{title}</span>
        {subtitle ? <span className="mini-player-subtitle">{subtitle}</span> : null}
      </div>
      <div className="mini-player-waveform" aria-hidden="true">
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            className="mini-player-bar"
            style={{
              height: `${12 + Math.sin(i * 0.7) * 10 + Math.cos(i * 1.3) * 6}px`,
              animationDelay: `${i * 60}ms`,
            }}
          />
        ))}
      </div>
      <div className="mini-player-controls">
        <button
          className="mini-player-btn"
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <rect x="4" y="3" width="4.5" height="14" rx="1" />
              <rect x="11.5" y="3" width="4.5" height="14" rx="1" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path d="M5 3.5L16.5 10 5 16.5z" />
            </svg>
          )}
        </button>
        <button className="mini-player-btn" aria-label="Next">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
            <path d="M3 2.5L11 9 3 15.5z" />
            <rect x="13" y="3" width="2.5" height="12" rx="0.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
