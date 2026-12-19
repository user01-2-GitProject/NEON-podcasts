"use client";

import { useState } from "react";

export default function AtlasOverlay({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        className="fivew-globe-btn"
        onClick={() => setOpen(true)}
        aria-label="Open the 5W Global Atlas"
        title="Open the 5W Global Atlas"
      >
        {children}
      </button>

      {open ? (
        <div className="fivew-atlas-overlay" role="dialog" aria-label="5W Global Atlas">
          <div className="fivew-atlas-bar">
            <h2>The 5W Global Atlas</h2>
            <button className="fivew-atlas-close" onClick={() => setOpen(false)}>
              Close ✕
            </button>
          </div>
          <iframe
            className="fivew-atlas-iframe"
            src="/5w-atlas.html"
            title="The 5W Global Atlas"
          />
        </div>
      ) : null}
    </>
  );
}
