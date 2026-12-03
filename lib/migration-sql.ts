export const BALANCE_MIGRATION_FILE = "supabase/migrations/20260103000000_gemsloot_balance_and_cashouts.sql"

export const BALANCE_MIGRATION_SQL = `alter table public.entries
  add column if not exists status text not null default 'confirmed'
    check (status in ('pending', 'confirmed')),
  add column if not exists gross_cents bigint
    check (gross_cents is null or gross_cents > 0),
  add column if not exists fee_ltc double precision
    check (fee_ltc is null or fee_ltc >= 0),
  add column if not exists ltc_cad double precision
    check (ltc_cad is null or ltc_cad > 0);

create table if not exists public.balance_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  balance_cents bigint not null check (balance_cents >= 0),
  occurred_on date not null,
  created_at timestamptz not null default now()
);

create index if not exists balance_snapshots_user_date_idx
  on public.balance_snapshots (user_id, occurred_on, created_at);

alter table public.balance_snapshots enable row level security;

create policy "balance_snapshots_select_own" on public.balance_snapshots
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "balance_snapshots_insert_own" on public.balance_snapshots
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "balance_snapshots_delete_own" on public.balance_snapshots
  for delete to authenticated using ((select auth.uid()) = user_id);
`
