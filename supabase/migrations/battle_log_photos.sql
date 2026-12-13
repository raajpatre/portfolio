alter table public.feed_entries
  add column title text,
  add column photos text[] not null default '{}',
  add constraint feed_entries_title_length
    check (title is null or char_length(btrim(title)) between 1 and 120),
  add constraint feed_entries_photo_limit
    check (cardinality(photos) <= 6),
  add constraint feed_entries_photo_title
    check (cardinality(photos) = 0 or title is not null);
