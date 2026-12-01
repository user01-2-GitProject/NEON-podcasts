import { mediaUrl } from "@/lib/media";

type SqlFn = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;

export const DISPLAY_NAME_MAX = 40;

export type Profile = {
  display_name: string;
  custom_display_name: string | null;
  avatar_url: string | null;
};

// Members who never set a name show up as the part of their email before the @.
export function fallbackName(email: string): string {
  return email.split("@")[0] || "listener";
}

// null clears the custom name; a string error is a client-safe validation message.
export function cleanDisplayName(input: unknown): { value: string | null } | { error: string } {
  if (input === null) return { value: null };
  if (typeof input !== "string") return { error: "display_name must be a string" };
  const value = input.replace(/\s+/g, " ").trim();
  if (!value) return { value: null };
  if (value.length > DISPLAY_NAME_MAX) return { error: `display_name is limited to ${DISPLAY_NAME_MAX} characters` };
  return { value };
}

export async function getProfile(db: SqlFn, email: string): Promise<Profile | null> {
  const rows = (await db`
    select display_name, avatar_media_id from users where email = ${email} limit 1
  `) as { display_name: string | null; avatar_media_id: string | null }[];
  const row = rows[0];
  if (!row) return null;
  return {
    display_name: row.display_name || fallbackName(email),
    custom_display_name: row.display_name,
    avatar_url: mediaUrl(row.avatar_media_id),
  };
}

// Applies only the provided fields. Returns the avatar media id that was
// replaced (so the caller can delete the old upload), or false when the user
// has no users row.
export async function updateProfile(
  db: SqlFn,
  email: string,
  changes: { displayName?: string | null; avatarMediaId?: string | null },
): Promise<{ replacedAvatarId: string | null } | false> {
  const rows = (await db`select avatar_media_id from users where email = ${email} limit 1`) as {
    avatar_media_id: string | null;
  }[];
  if (!rows[0]) return false;
  const previousAvatar = rows[0].avatar_media_id;
  const setName = changes.displayName !== undefined;
  const setAvatar = changes.avatarMediaId !== undefined;
  await db`
    update users set
      display_name = case when ${setName} then ${changes.displayName ?? null} else display_name end,
      avatar_media_id = case when ${setAvatar} then ${changes.avatarMediaId ?? null}::uuid else avatar_media_id end
    where email = ${email}
  `;
  const replaced = setAvatar && previousAvatar && previousAvatar !== changes.avatarMediaId ? previousAvatar : null;
  return { replacedAvatarId: replaced };
}
