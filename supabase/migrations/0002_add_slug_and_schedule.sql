alter table public.cake_configs
  add column if not exists slug text,
  add column if not exists scheduled_for timestamptz,
  add column if not exists released_at timestamptz;

update public.cake_configs
set slug = coalesce(slug, id)
where slug is null;

alter table public.cake_configs
  alter column slug set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'cake_configs_slug_key'
      and conrelid = 'public.cake_configs'::regclass
  ) then
    alter table public.cake_configs
      add constraint cake_configs_slug_key unique (slug);
  end if;
end $$;