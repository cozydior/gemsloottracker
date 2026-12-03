alter table public.categories
  add column if not exists icon text
  check (icon is null or char_length(icon) <= 200000);
