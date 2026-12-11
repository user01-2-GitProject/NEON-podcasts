-- Add is_admin flag to users table.
-- Admins can edit any show, not just their own.
alter table users add column if not exists is_admin boolean not null default false;
