// Built-in NEON sticker pack. Files live in public/stickers/<id>.svg and are
// animated with CSS inside the SVG, so they move wherever an <img> shows them.
// Messages store only the sticker id, validated against this list.
export const STICKERS = [
  { id: "neon-wave", label: "Wave" },
  { id: "on-air", label: "On air" },
  { id: "mic-drop", label: "Mic drop" },
  { id: "headphones", label: "Vibing" },
  { id: "heart", label: "Love it" },
  { id: "fire", label: "Fire" },
  { id: "laugh", label: "LOL" },
  { id: "mind-blown", label: "Mind blown" },
] as const;

export type StickerId = (typeof STICKERS)[number]["id"];

export function isStickerId(value: unknown): value is StickerId {
  return typeof value === "string" && STICKERS.some((sticker) => sticker.id === value);
}

export function stickerUrl(id: StickerId): string {
  return `/stickers/${id}.svg`;
}
