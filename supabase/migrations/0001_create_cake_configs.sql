create table if not exists public.cake_configs (
  id text primary key,
  config jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.cake_configs enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'cake_configs'
      and policyname = 'public read cake configs'
  ) then
    create policy "public read cake configs"
      on public.cake_configs
      for select
      using (true);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'cake_configs'
      and policyname = 'public insert cake configs'
  ) then
    create policy "public insert cake configs"
      on public.cake_configs
      for insert
      with check (true);
  end if;
end $$;