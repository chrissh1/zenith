create extension if not exists "pgcrypto";

do $$
begin
  if not exists (select 1 from pg_type where typname = 'milestone_status') then
    create type public.milestone_status as enum ('pending', 'completed');
  end if;
end $$;

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  title text not null,
  description text not null default '',
  estimated_pomodoros integer not null default 1 check (estimated_pomodoros > 0),
  status public.milestone_status not null default 'pending',
  "order" integer not null default 0
);

create table if not exists public.brain_dumps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  content text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists goals_user_id_created_at_idx
  on public.goals (user_id, created_at desc);

create index if not exists milestones_goal_id_order_idx
  on public.milestones (goal_id, "order");

create index if not exists brain_dumps_user_goal_created_at_idx
  on public.brain_dumps (user_id, goal_id, created_at desc);

alter table public.goals enable row level security;
alter table public.milestones enable row level security;
alter table public.brain_dumps enable row level security;

drop policy if exists "Users can manage their own goals" on public.goals;
create policy "Users can manage their own goals"
  on public.goals
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage milestones for their goals" on public.milestones;
create policy "Users can manage milestones for their goals"
  on public.milestones
  for all
  using (
    exists (
      select 1 from public.goals
      where goals.id = milestones.goal_id
      and goals.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.goals
      where goals.id = milestones.goal_id
      and goals.user_id = auth.uid()
    )
  );

drop policy if exists "Users can manage their own brain dumps" on public.brain_dumps;
create policy "Users can manage their own brain dumps"
  on public.brain_dumps
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
