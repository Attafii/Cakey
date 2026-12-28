begin;

alter table public.cake_configs
  add column if not exists share_token_hash text;
create unique index if not exists cake_configs_share_token_hash_key
  on public.cake_configs (share_token_hash)
  where share_token_hash is not null;

alter table public.cake_configs enable row level security;
drop policy if exists "public read cake configs" on public.cake_configs;
drop policy if exists "public insert cake configs" on public.cake_configs;
revoke all on table public.cake_configs from public, anon, authenticated;
grant select, insert on table public.cake_configs to service_role;

create table if not exists public.cakey_rate_buckets (
  scope text not null,
  bucket_key text not null,
  window_start timestamptz not null,
  hits integer not null check (hits >= 0),
  primary key (scope, bucket_key, window_start)
);
create index if not exists cakey_rate_buckets_age_idx on public.cakey_rate_buckets (window_start);
alter table public.cakey_rate_buckets enable row level security;
revoke all on table public.cakey_rate_buckets from public, anon, authenticated;
grant select, insert, update, delete on public.cakey_rate_buckets to service_role;

create or replace function public.consume_cakey_quota(p_scope text, p_client_hash text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_now timestamptz := statement_timestamp();
  v_global_start timestamptz;
  v_client_start timestamptz;
  v_global_limit integer;
  v_client_limit integer;
  v_hits integer;
begin
  if p_client_hash is null or p_client_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;
  if p_scope = 'create' then
    v_global_start := date_bin(interval '1 day', v_now, '2000-01-01T00:00:00Z'::timestamptz);
    v_client_start := date_bin(interval '10 minutes', v_now, '2000-01-01T00:00:00Z'::timestamptz);
    v_global_limit := 100;
    v_client_limit := 5;
  elsif p_scope = 'read' then
    v_global_start := date_bin(interval '10 minutes', v_now, '2000-01-01T00:00:00Z'::timestamptz);
    v_client_start := v_global_start;
    v_global_limit := 1200;
    v_client_limit := 60;
  else
    return false;
  end if;

  -- Bound retention without a cron or a cleanup query on every request.
  if random() < 0.02 then
    delete from public.cakey_rate_buckets where window_start < v_now - interval '2 days';
  end if;

  -- Lock the global bucket first, then spend it only for an accepted client.
  insert into public.cakey_rate_buckets (scope, bucket_key, window_start, hits)
    values (p_scope, 'global', v_global_start, 0)
    on conflict (scope, bucket_key, window_start) do nothing;
  select hits into v_hits from public.cakey_rate_buckets
    where scope = p_scope and bucket_key = 'global' and window_start = v_global_start
    for update;
  if v_hits is null or v_hits >= v_global_limit then return false; end if;

  insert into public.cakey_rate_buckets as buckets (scope, bucket_key, window_start, hits)
    values (p_scope, p_client_hash, v_client_start, 1)
    on conflict (scope, bucket_key, window_start) do update
      set hits = buckets.hits + 1 where buckets.hits < v_client_limit
    returning hits into v_hits;
  if v_hits is null then return false; end if;

  update public.cakey_rate_buckets set hits = hits + 1
    where scope = p_scope and bucket_key = 'global' and window_start = v_global_start;
  return true;
end;
$$;

revoke all on function public.consume_cakey_quota(text, text) from public, anon, authenticated;
grant execute on function public.consume_cakey_quota(text, text) to service_role;

commit;