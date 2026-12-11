-- Per-show category/genre so the genre carousel can filter shows.
alter table shows add column if not exists category text not null default '';
