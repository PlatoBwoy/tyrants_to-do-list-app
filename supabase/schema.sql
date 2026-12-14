-- Run this once in Supabase: SQL Editor > New query > paste > Run.
create table public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);
create table public.items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text text not null check (length(trim(text)) > 0),
  done boolean not null default false,
  due_date date,
  position double precision not null default extract(epoch from clock_timestamp()),
  created_at timestamptz not null default now()
);
create index on public.lists (user_id);
create index on public.items (list_id);

alter table public.lists enable row level security;
alter table public.items enable row level security;

-- Users can only see and change their own rows, even if they tamper with API requests.
create policy "own lists" on public.lists for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Items must also belong to a list the user owns.
create policy "own items" on public.items for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.lists l where l.id = list_id and l.user_id = (select auth.uid())));
