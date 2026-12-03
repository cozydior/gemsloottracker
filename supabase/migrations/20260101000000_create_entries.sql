create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  color text not null default '#3d95ff',
  created_at timestamptz not null default now()
);

create unique index if not exists categories_user_name_idx
  on public.categories (user_id, lower(btrim(name)));

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('purchase', 'transfer')),
  amount_cents bigint not null check (amount_cents > 0),
  occurred_on date not null,
  note text not null default '',
  category_id uuid references public.categories (id) on delete set null,
  tfsa_moved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists entries_user_date_idx
  on public.entries (user_id, occurred_on, created_at);

create index if not exists entries_category_idx on public.entries (category_id);

alter table public.categories enable row level security;
alter table public.entries enable row level security;

create policy "categories_select_own" on public.categories
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "categories_insert_own" on public.categories
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "categories_update_own" on public.categories
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "categories_delete_own" on public.categories
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "entries_select_own" on public.entries
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "entries_insert_own" on public.entries
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and (
      category_id is null
      or exists (
        select 1 from public.categories c
        where c.id = category_id and c.user_id = (select auth.uid())
      )
    )
  );
create policy "entries_update_own" on public.entries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      category_id is null
      or exists (
        select 1 from public.categories c
        where c.id = category_id and c.user_id = (select auth.uid())
      )
    )
  );
create policy "entries_delete_own" on public.entries
  for delete to authenticated using ((select auth.uid()) = user_id);
