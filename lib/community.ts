// Community chat: a network-wide Lounge plus one room per show. Messages carry
// text, an optional built-in sticker and an optional uploaded image (GIFs
// animate). Author emails never leave the server; rooms show display names
// and profile pictures instead.
import { mediaUrl, UUID_RE } from "@/lib/media";
import { fallbackName } from "@/lib/profile";
import { isStickerId, stickerUrl, type StickerId } from "@/lib/stickers";

type SqlFn = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;

export const LOUNGE = "lounge";
export const MESSAGE_MAX = 2000;
export const ROOM_HISTORY = 100;

export type CommunityMessage = {
  id: string;
  body: string;
  sticker_url: string | null;
  media_url: string | null;
  created_at: string;
  author: { name: string; avatar_url: string | null };
  mine: boolean;
  can_delete: boolean;
};

export type Room = { id: string; title: string; cover_url: string | null };

// "lounge" → null (the Lounge); a show uuid → that id; anything else is invalid.
export function roomShowId(room: unknown): string | null | undefined {
  if (room === LOUNGE) return null;
  return typeof room === "string" && UUID_RE.test(room) ? room.toLowerCase() : undefined;
}

export type NewMessage = { body: string; sticker: StickerId | null };

// `hasImage` is true when the request also carries an image upload, which on
// its own is enough content for a message.
export function checkMessage(input: { body?: unknown; sticker?: unknown }, hasImage: boolean): NewMessage | { error: string } {
  if (input.body != null && typeof input.body !== "string") return { error: "body must be a string" };
  const body = typeof input.body === "string" ? input.body.trim() : "";
  if (body.length > MESSAGE_MAX) return { error: `messages are limited to ${MESSAGE_MAX} characters` };
  const sticker = input.sticker == null || input.sticker === "" ? null : input.sticker;
  if (sticker !== null && !isStickerId(sticker)) return { error: "unknown sticker" };
  if (!body && !sticker && !hasImage) return { error: "say something, or send a sticker or GIF" };
  return { body, sticker };
}

export async function listRooms(db: SqlFn): Promise<Room[]> {
  const rows = (await db`
    select s.id, s.title, s.cover_media_id
    from shows s
    where exists (select 1 from episodes e where e.show_id = s.id and e.status = 'published')
    order by s.title asc
  `) as { id: string; title: string; cover_media_id: string | null }[];
  return [
    { id: LOUNGE, title: "Lounge", cover_url: null },
    ...rows.map((row) => ({ id: row.id, title: row.title, cover_url: mediaUrl(row.cover_media_id) })),
  ];
}

export async function listMessages(
  db: SqlFn,
  opts: { showId: string | null; viewerEmail: string; viewerIsOwner: boolean },
): Promise<CommunityMessage[]> {
  const rows = (await db`
    select m.id, m.body, m.sticker, m.media_id, m.created_at, m.author_email,
           u.display_name, u.avatar_media_id
    from community_messages m
    left join users u on u.email = m.author_email
    where m.show_id is not distinct from ${opts.showId}::uuid
    order by m.created_at desc
    limit ${ROOM_HISTORY}
  `) as {
    id: string;
    body: string;
    sticker: string | null;
    media_id: string | null;
    created_at: string | Date;
    author_email: string;
    display_name: string | null;
    avatar_media_id: string | null;
  }[];
  return rows.reverse().map((row) => {
    const mine = row.author_email === opts.viewerEmail;
    return {
      id: row.id,
      body: row.body,
      sticker_url: isStickerId(row.sticker) ? stickerUrl(row.sticker) : null,
      media_url: mediaUrl(row.media_id),
      created_at: new Date(row.created_at).toISOString(),
      author: { name: row.display_name || fallbackName(row.author_email), avatar_url: mediaUrl(row.avatar_media_id) },
      mine,
      can_delete: mine || opts.viewerIsOwner,
    };
  });
}

export async function postMessage(
  db: SqlFn,
  opts: { authorEmail: string; showId: string | null; message: NewMessage; mediaId: string | null },
): Promise<string> {
  const rows = (await db`
    insert into community_messages (author_email, show_id, body, sticker, media_id)
    values (${opts.authorEmail}, ${opts.showId}::uuid, ${opts.message.body}, ${opts.message.sticker}, ${opts.mediaId}::uuid)
    returning id
  `) as { id: string }[];
  return rows[0].id;
}

// Authors may delete their own messages; owners may delete any (moderation).
// Returns the attached media id so the caller can remove the upload too.
export async function deleteMessage(
  db: SqlFn,
  opts: { id: string; viewerEmail: string; viewerIsOwner: boolean },
): Promise<{ deleted: false } | { deleted: true; mediaId: string | null }> {
  if (!UUID_RE.test(opts.id)) return { deleted: false };
  const rows = (await db`
    delete from community_messages
    where id = ${opts.id} and (${opts.viewerIsOwner} or author_email = ${opts.viewerEmail})
    returning media_id
  `) as { media_id: string | null }[];
  return rows[0] ? { deleted: true, mediaId: rows[0].media_id } : { deleted: false };
}
