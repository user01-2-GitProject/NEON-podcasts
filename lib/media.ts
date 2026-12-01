// Uploaded community images: profile pictures, show cover art and chat attachments.
// The type is decided by sniffing the file's magic bytes, never by the client's
// Content-Type, and SVG is never accepted (it can carry script). GIF bytes are
// stored and served untouched so animation survives.

type SqlFn = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;

export type MediaKind = "avatar" | "cover" | "chat";
export type ImageType = "image/gif" | "image/png" | "image/jpeg" | "image/webp";

// Vercel caps request bodies at 4.5 MB, so nothing here may exceed 4 MB.
export const MEDIA_MAX_BYTES: Record<MediaKind, number> = {
  avatar: 2 * 1024 * 1024,
  cover: 4 * 1024 * 1024,
  chat: 4 * 1024 * 1024,
};

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function sniffImageType(bytes: Uint8Array): ImageType | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes.length >= 6 && (ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a")) return "image/gif";
  if (bytes.length >= 8 && bytes[0] === 0x89 && ascii(1, 4) === "PNG" && bytes[4] === 0x0d && bytes[5] === 0x0a) {
    return "image/png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

export function mediaUrl(id: string | null | undefined): string | null {
  return id ? `/api/media/${id}` : null;
}

export type UploadedImage = { bytes: Uint8Array; type: ImageType };
export type UploadError = { error: string; status: number };

const tooLarge = (kind: MediaKind): UploadError => ({
  error: `file is too large (max ${MEDIA_MAX_BYTES[kind] / (1024 * 1024)} MB)`,
  status: 413,
});

// Validates an upload; returns the sniffed type or a client-safe error.
export function checkUpload(kind: MediaKind, bytes: Uint8Array): UploadedImage | UploadError {
  if (bytes.length === 0) return { error: "file is empty", status: 400 };
  if (bytes.length > MEDIA_MAX_BYTES[kind]) return tooLarge(kind);
  const type = sniffImageType(bytes);
  if (!type) return { error: "only GIF, PNG, JPEG or WebP images are allowed", status: 415 };
  return { bytes, type };
}

// Reads the multipart `file` field. null means no file was attached.
export async function formImage(form: FormData, kind: MediaKind): Promise<UploadedImage | UploadError | null> {
  const file = form.get("file");
  if (file === null || file === "") return null;
  if (typeof file === "string") return { error: "file must be an upload", status: 400 };
  if (file.size === 0 && !file.name) return null;
  if (file.size > MEDIA_MAX_BYTES[kind]) return tooLarge(kind);
  return checkUpload(kind, new Uint8Array(await file.arrayBuffer()));
}

export async function saveMedia(
  db: SqlFn,
  opts: { ownerEmail: string; kind: MediaKind; image: UploadedImage },
): Promise<string> {
  const b64 = Buffer.from(opts.image.bytes).toString("base64");
  const rows = (await db`
    insert into media (owner_email, kind, content_type, byte_size, data)
    values (${opts.ownerEmail}, ${opts.kind}, ${opts.image.type}, ${opts.image.bytes.length}, decode(${b64}, 'base64'))
    returning id
  `) as { id: string }[];
  return rows[0].id;
}

export async function getMedia(
  db: SqlFn,
  id: string,
): Promise<{ kind: MediaKind; contentType: ImageType; bytes: Buffer } | null> {
  if (!UUID_RE.test(id)) return null;
  const rows = (await db`
    select kind, content_type, data from media where id = ${id} limit 1
  `) as { kind: MediaKind; content_type: ImageType; data: Buffer }[];
  const row = rows[0];
  return row ? { kind: row.kind, contentType: row.content_type, bytes: Buffer.from(row.data) } : null;
}

export async function deleteMedia(db: SqlFn, id: string | null | undefined): Promise<void> {
  if (!id) return;
  await db`delete from media where id = ${id}`;
}
