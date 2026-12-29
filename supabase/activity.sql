-- Optional owner dashboard. A new peer ID marks a new admission.
begin;
create table if not exists public.room_joins (
  join_id text primary key,
  room_id text not null,
  session_id text not null,
  display_name text not null check (length(display_name) between 1 and 24),
  joined_at timestamptz not null default now()
);
create index if not exists room_joins_recent on public.room_joins(room_id, joined_at desc);
alter table public.room_joins enable row level security;
revoke all on public.room_joins from public, anon, authenticated;
grant select, insert on public.room_joins to service_role;

create or replace function public.room_activity(page_number integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with rooms as (
    select room_id, min(joined_at) as first_seen, max(joined_at) as latest,
           count(*) as joins, count(distinct session_id) as sessions
    from public.room_joins group by room_id
  ), recent as (
    select * from rooms order by latest desc, room_id
    limit 20 offset (greatest(page_number, 1) - 1)::bigint * 20
  )
  select jsonb_build_object(
    'rooms', count(*),
    'sessions', coalesce(sum(sessions), 0),
    'joins', coalesce(sum(joins), 0),
    'items', (select coalesce(jsonb_agg(to_jsonb(r) || jsonb_build_object(
      'names', (select array_agg(distinct j.display_name order by j.display_name)
                from public.room_joins j where j.room_id = r.room_id)
    ) order by r.latest desc, r.room_id), '[]'::jsonb) from recent r)
  ) from rooms;
$$;
revoke all on function public.room_activity(integer) from public, anon, authenticated;
grant execute on function public.room_activity(integer) to service_role;
commit;
