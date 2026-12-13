alter table public.feed_entries
  drop constraint feed_entries_category_check,
  add constraint feed_entries_category_check
    check (category in ('win', 'launch', 'event', 'contribution', 'life', 'blogs'));
