"use client";

import { useEffect } from "react";

/**
 * Full-screen overlay that blocks navigation and interaction while an episode
 * is being made. Also fires `beforeunload` so the browser warns on tab-close
 * or refresh.
 */
export default function RenderGuard({
  active,
  progress,
}: {
  active: boolean;
  progress: string | null;
}) {
  // Warn before tab close / refresh
  useEffect(() => {
    if (!active) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Legacy browsers need returnValue
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [active]);

  // Block browser back/forward with a pushState trick
  useEffect(() => {
    if (!active) return;
    const block = () => {
      window.history.pushState(null, "", window.location.href);
    };
    // Push an extra history entry so "back" stays on the same page
    window.history.pushState(null, "", window.location.href);
    window.addEventListener("popstate", block);
    return () => window.removeEventListener("popstate", block);
  }, [active]);

  if (!active) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label="Episode is being made"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg, #183341)",
        color: "var(--text, #F9F2E2)",
        padding: 24,
        textAlign: "center",
      }}
    >
      <div className="render-guard-spinner" aria-hidden="true" />
      <h2 style={{ margin: "24px 0 8px", fontSize: 22 }}>
        Making your episode
      </h2>
      <p
        style={{
          margin: 0,
          fontSize: 16,
          color: "var(--muted, #B9C3C5)",
          maxWidth: 320,
          lineHeight: 1.5,
        }}
      >
        {progress || "Hang tight — this takes a few minutes."}
      </p>
      <p
        style={{
          marginTop: 16,
          fontSize: 14,
          color: "var(--warn, #D9C79A)",
          fontWeight: 600,
        }}
      >
        Please stay on this page until it's done.
      </p>
      <style>{`
        .render-guard-spinner {
          width: 48px;
          height: 48px;
          border: 4px solid var(--border, #36586A);
          border-top-color: var(--accent, #D9C79A);
          border-radius: 50%;
          animation: render-guard-spin 0.9s linear infinite;
        }
        @keyframes render-guard-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
