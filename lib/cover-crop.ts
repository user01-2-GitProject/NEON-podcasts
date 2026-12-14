// The maths behind the cover crop box (components/CoverCropper.tsx). Pure, so
// it can be tested without a browser.
//
// The picture sits behind a square frame `frame` px wide. `scale` is screen
// px per picture px; (x, y) is where the picture's top-left corner sits,
// measured from the frame's top-left. The picture always covers the frame.

export const COVER_OUT_PX = 3000; // Apple's preferred size.
export const MAX_ZOOM = 4;

export interface Crop {
  x: number;
  y: number;
  scale: number;
}

/** Smallest scale at which the picture still fills the square. */
export function minScale(frame: number, w: number, h: number): number {
  return frame / Math.min(w, h);
}

/** Keep the picture covering the whole frame (no empty edges). */
export function clampCrop(c: Crop, frame: number, w: number, h: number): Crop {
  const scale = Math.min(Math.max(c.scale, minScale(frame, w, h)), minScale(frame, w, h) * MAX_ZOOM);
  const x = Math.min(0, Math.max(frame - w * scale, c.x));
  const y = Math.min(0, Math.max(frame - h * scale, c.y));
  return { x, y, scale };
}

/** Starting position: fill the frame, centred. */
export function centredCrop(frame: number, w: number, h: number): Crop {
  const scale = minScale(frame, w, h);
  return { x: (frame - w * scale) / 2, y: (frame - h * scale) / 2, scale };
}

/** Zoom to `zoom` (1 = fill, up to MAX_ZOOM) around the point (px, py) in the frame. */
export function zoomCrop(c: Crop, zoom: number, frame: number, w: number, h: number, px = frame / 2, py = frame / 2): Crop {
  const scale = minScale(frame, w, h) * zoom;
  const ix = (px - c.x) / c.scale;
  const iy = (py - c.y) / c.scale;
  return clampCrop({ x: px - ix * scale, y: py - iy * scale, scale }, frame, w, h);
}

/** Where to draw the picture on the out × out canvas. */
export function outputRect(c: Crop, frame: number, w: number, h: number, out = COVER_OUT_PX) {
  const r = out / frame;
  return { dx: c.x * r, dy: c.y * r, dw: w * c.scale * r, dh: h * c.scale * r };
}
