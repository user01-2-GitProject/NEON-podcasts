"use client";

// A square crop box for covers. Drag the picture to move it, pinch or use the
// slider to zoom, then Save. Out comes a 3000 × 3000 RGB JPEG (what Apple
// prefers), so nobody has to resize anything by hand.
import { useEffect, useRef, useState } from "react";
import { COVER_OUT_PX, MAX_ZOOM, centredCrop, clampCrop, minScale, outputRect, zoomCrop, type Crop } from "@/lib/cover-crop";

const TARGET_BYTES = 2 * 1024 * 1024; // keeps feeds quick; the server allows 4 MB

export default function CoverCropper({ file, onCancel, onDone }: { file: File; onCancel: () => void; onDone: (jpeg: File) => void }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [frame, setFrame] = useState(300);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  // Load the picked file.
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => setImg(el);
    el.onerror = () => setError("We couldn't open that picture. Try a JPG or PNG.");
    el.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Measure the frame (it shrinks to fit small phones).
  useEffect(() => {
    const measure = () => setFrame(frameRef.current?.clientWidth || 300);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Start centred, and re-fit if the frame size changes.
  useEffect(() => {
    if (img) setCrop(centredCrop(frame, img.naturalWidth, img.naturalHeight));
  }, [img, frame]);

  const w = img?.naturalWidth ?? 1;
  const h = img?.naturalHeight ?? 1;
  const zoom = crop ? crop.scale / minScale(frame, w, h) : 1;
  const small = !!img && Math.min(w, h) < 1400;

  function onPointerDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !crop || !img) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const z = Math.min(MAX_ZOOM, Math.max(1, (pinch.current.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.dist));
      setCrop(zoomCrop(crop, z, frame, w, h));
    } else if (pointers.current.size === 1) {
      setCrop(clampCrop({ ...crop, x: crop.x + e.clientX - prev.x, y: crop.y + e.clientY - prev.y }, frame, w, h));
    }
  }

  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }

  async function save() {
    if (!img || !crop) return;
    setSaving(true);
    setError(null);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = COVER_OUT_PX;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no canvas");
      ctx.fillStyle = "#000"; // Apple refuses see-through covers.
      ctx.fillRect(0, 0, COVER_OUT_PX, COVER_OUT_PX);
      ctx.imageSmoothingQuality = "high";
      const r = outputRect(crop, frame, w, h);
      ctx.drawImage(img, r.dx, r.dy, r.dw, r.dh);
      let blob: Blob | null = null;
      for (const q of [0.9, 0.8, 0.7, 0.6]) {
        blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", q));
        if (blob && blob.size <= TARGET_BYTES) break;
      }
      if (!blob) throw new Error("no blob");
      onDone(new File([blob], "cover.jpg", { type: "image/jpeg" }));
    } catch {
      setError("We couldn't make the cover on this device. Try a smaller picture.");
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fit your cover"
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      <div style={{ width: "100%", maxWidth: 440, display: "flex", flexDirection: "column", gap: 12, color: "var(--text)" }}>
        <strong style={{ fontSize: 18 }}>Fit your cover</strong>
        <span className="muted">Drag to move it. Pinch or slide to zoom. What&apos;s in the box is your cover.</span>
        <div
          ref={frameRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{ position: "relative", width: "100%", aspectRatio: "1 / 1", overflow: "hidden", borderRadius: 8, outline: "2px solid var(--accent)", background: "var(--panel)", touchAction: "none", cursor: "grab" }}
        >
          {img && crop ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img.src}
              alt=""
              draggable={false}
              style={{ position: "absolute", left: 0, top: 0, width: w * crop.scale, height: h * crop.scale, maxWidth: "none", transform: `translate(${crop.x}px, ${crop.y}px)`, userSelect: "none", pointerEvents: "none" }}
            />
          ) : null}
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span aria-hidden>−</span>
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            aria-label="Zoom"
            disabled={!crop}
            onChange={(e) => crop && setCrop(zoomCrop(crop, Number(e.target.value), frame, w, h))}
            style={{ flex: 1 }}
          />
          <span aria-hidden>+</span>
        </label>
        {small ? <span className="muted">This picture is small, so the cover may look a bit soft.</span> : null}
        {error ? <p className="error">{error}</p> : null}
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn" disabled={!crop || saving} onClick={() => void save()} style={{ flex: 1 }}>
            {saving ? "Saving…" : "Save cover"}
          </button>
          <button type="button" className="btn secondary" disabled={saving} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
