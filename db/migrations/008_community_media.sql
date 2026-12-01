-- Community media: uploaded images (profile pictures, show cover art, chat attachments).
-- GIFs are first-class: bytes are served back untouched so animation is preserved.
create table if not exists media (
  id uuid primary key default gen_random_uuid(),
  owner_email text not null,
  kind text not null check (kind in ('avatar', 'cover', 'chat')),
  content_type text not null check (content_type in ('image/gif', 'image/png', 'image/jpeg', 'image/webp')),
  byte_size integer not null,
  data bytea not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_media_owner on media(owner_email);

alter table users add column if not exists display_name text;
alter table users add column if not exists avatar_media_id uuid references media(id) on delete set null;
alter table shows add column if not exists cover_media_id uuid references media(id) on delete set null;

-- Community chat: show_id null is the network-wide Lounge, otherwise a per-show room.
create table if not exists community_messages (
  id uuid primary key default gen_random_uuid(),
  author_email text not null,
  show_id uuid references shows(id) on delete cascade,
  body text not null default '' check (length(body) <= 2000),
  sticker text,
  media_id uuid references media(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_community_messages_room on community_messages(show_id, created_at desc);
