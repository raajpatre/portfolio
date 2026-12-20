alter table public.feed_entries
  add column photo_crops jsonb not null default '[]'::jsonb,
  add constraint feed_entries_photo_crops_match_photos
    check (
      case when jsonb_typeof(photo_crops) = 'array'
        then jsonb_array_length(photo_crops) in (0, cardinality(photos))
        else false
      end
    );
