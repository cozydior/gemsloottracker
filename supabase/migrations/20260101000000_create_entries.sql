create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('purchase', 'transfer')),
  amount_cents bigint not null check (amount_cents > 0),
  occurred_on date not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists entries_user_date_idx
  on public.entries (user_id, occurred_on, created_at);

alter table public.entries enable row level security;

create policy "entries_select_own" on public.entries
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "entries_insert_own" on public.entries
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "entries_update_own" on public.entries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "entries_delete_own" on public.entries
  for delete to authenticated using ((select auth.uid()) = user_id);
