alter table public.entries
  add column if not exists kept_done boolean not null default false;
