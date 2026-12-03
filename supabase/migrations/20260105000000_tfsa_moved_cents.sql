alter table public.entries
  add column if not exists tfsa_moved_cents bigint
    check (tfsa_moved_cents is null or tfsa_moved_cents >= 0);
